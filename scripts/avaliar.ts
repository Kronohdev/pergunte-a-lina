import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  CONJUNTOS_PERGUNTA,
  CORPUS_PERGUNTA,
  LIMITES,
  MENSAGENS,
  TEMPERATURA_MODELO,
  type ConjuntoPergunta,
  type CorpusPergunta,
  type Fracao,
  type ModoBusca,
  type ResultadoAvaliacao,
} from "../src/lib/contratos";
import {
  carregarGabarito,
  executarAvaliacao,
  filtrarPerguntas,
  montarSobreposicao,
  resumir,
} from "../src/lib/avaliacao/avaliar";
import { julgar } from "../src/lib/avaliacao/juiz";
import { carregarCorpusLocal } from "../src/lib/corpus/carregar";
import { lerConfigDeepseek, lerConfigSupabase } from "../src/lib/env";
import { executarNucleo, criarDependenciasPadrao } from "../src/lib/nucleo/nucleo";
import { criarClienteSupabase } from "../src/lib/supabase/criar-cliente";

try {
  process.loadEnvFile(".env");
} catch {
  /* sem .env: segue com o ambiente atual */
}

// Preenchidos a cada execução do núcleo (modelo e modo de busca observados).
const modelosDaExecucao: string[] = [];
const modosDaExecucao: string[] = [];

function falhar(mensagem: string): never {
  console.error(mensagem);
  process.exit(1);
}

interface Opcoes {
  conjunto: ConjuntoPergunta | "completo";
  corpus: CorpusPergunta | "todos";
  ids: string[] | null;
  semJuiz: boolean;
  semBanco: boolean;
  concorrencia: number;
}

function lerOpcoes(args: string[]): Opcoes {
  const o: Opcoes = {
    conjunto: "desenvolvimento",
    corpus: "todos",
    ids: null,
    semJuiz: false,
    semBanco: false,
    concorrencia: 4,
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const valor = () => {
      const v = args[++i];
      if (v === undefined) falhar(`Falta o valor da opção ${a}.`);
      return v;
    };
    if (a === "--conjunto") {
      const v = valor();
      if (v !== "completo" && !(CONJUNTOS_PERGUNTA as readonly string[]).includes(v)) {
        falhar(`Valor inválido para --conjunto: "${v}". Use desenvolvimento, reservado ou completo.`);
      }
      o.conjunto = v as Opcoes["conjunto"];
    } else if (a === "--corpus") {
      const v = valor();
      if (v !== "todos" && !(CORPUS_PERGUNTA as readonly string[]).includes(v)) {
        falhar(`Valor inválido para --corpus: "${v}". Use todos, oficial ou adversarial.`);
      }
      o.corpus = v as Opcoes["corpus"];
    } else if (a === "--ids") {
      const ids = valor()
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (ids.length === 0) falhar("Informe ao menos um id em --ids (ex.: --ids Q01,Q05).");
      o.ids = ids;
    } else if (a === "--concorrencia") {
      const v = valor();
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 8) falhar(`Valor inválido para --concorrencia: "${v}". Use um número de 1 a 8.`);
      o.concorrencia = n;
    } else if (a === "--sem-juiz") o.semJuiz = true;
    else if (a === "--sem-banco") o.semBanco = true;
    else falhar(`Opção desconhecida: ${a}`);
  }
  return o;
}

const dois = (n: number) => String(n).padStart(2, "0");

function nomeArquivo(data: Date, conjunto: string, parcial: boolean): string {
  const d = `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
  const h = `${dois(data.getHours())}-${dois(data.getMinutes())}-${dois(data.getSeconds())}`;
  return `${d}_${h}_${conjunto}${parcial ? "_parcial" : ""}.json`;
}

function formatarFracao(f: Fracao): string {
  const p = f.total === 0 ? "-" : `${Math.round((f.acertos / f.total) * 100)}%`;
  return `${f.acertos}/${f.total} (${p})`;
}

async function principal() {
  const opcoes = lerOpcoes(process.argv.slice(2));

  const configDeepseek = lerConfigDeepseek();
  if (!configDeepseek) falhar(MENSAGENS.DEEPSEEK_AUSENTE);
  const configSupabase = lerConfigSupabase();
  if (!configSupabase) falhar(MENSAGENS.SUPABASE_AUSENTE);
  const supabase = criarClienteSupabase(configSupabase);

  const gabarito = await carregarGabarito();
  const perguntas = filtrarPerguntas(gabarito, {
    conjunto: opcoes.conjunto,
    corpus: opcoes.corpus,
    ids: opcoes.ids,
  });
  if (perguntas.length === 0) falhar("Nenhuma pergunta do gabarito corresponde aos filtros informados.");

  const oficial = await carregarCorpusLocal();
  const adversarial = await carregarCorpusLocal({
    sobreposicoes: path.join(process.cwd(), "eval", "corpus-adversarial"),
  });
  const sobreposicao = montarSobreposicao(oficial, adversarial);

  console.log(`Avaliando ${perguntas.length} perguntas (conjunto ${opcoes.conjunto}, concorrência ${opcoes.concorrencia})...`);

  const { resultados, duracao_ms } = await executarAvaliacao(
    perguntas,
    sobreposicao,
    {
      executar: async (q, s) => {
        const r = await executarNucleo(
          { pergunta: q.pergunta, dataReferencia: q.data_referencia, sobreposicao: s },
          criarDependenciasPadrao(supabase, configDeepseek),
        );
        if (r.modelo) modelosDaExecucao.push(r.modelo);
        if (r.modo_busca) modosDaExecucao.push(r.modo_busca);
        return r;
      },
      julgar: opcoes.semJuiz ? null : (q, r) => julgar({ pergunta: q, resultado: r }, configDeepseek),
      aoConcluir: (r) =>
        console.log(
          r.acertou
            ? `${r.id} ✓ ${r.acao_obtida}`
            : `${r.id} ✗ esperado ${r.acao_esperada}, obtido ${r.acao_obtida ?? "erro"}`,
        ),
    },
    opcoes.concorrencia,
  );

  const modelosResolvidos = [...new Set(modelosDaExecucao)];
  const modosBusca = [...new Set(modosDaExecucao)] as ModoBusca[];

  const configuracao = {
    modelo_configurado: configDeepseek.modelo,
    modelos_resolvidos: modelosResolvidos,
    temperatura: TEMPERATURA_MODELO,
    limite_itens_busca: LIMITES.ITENS_BUSCA,
    juiz: !opcoes.semJuiz,
    filtro_corpus: opcoes.corpus,
    filtro_ids: opcoes.ids,
    modos_busca: modosBusca,
  };
  const resumo = resumir(resultados, configuracao);

  const agora = new Date();
  const avaliacao: ResultadoAvaliacao = {
    id: crypto.randomUUID(),
    criado_em: agora.toISOString(),
    origem: "script",
    modelo: modelosResolvidos[0] ?? configDeepseek.modelo,
    versao_base: oficial.manifesto.versao_base,
    conjunto: opcoes.conjunto,
    resumo,
    resultados,
    duracao_ms,
  };

  const parcial = opcoes.ids !== null || opcoes.corpus !== "todos";
  const pasta = path.join(process.cwd(), "eval", "resultados");
  await mkdir(pasta, { recursive: true });
  const caminho = path.join(pasta, nomeArquivo(agora, opcoes.conjunto, parcial));
  await writeFile(caminho, JSON.stringify(avaliacao, null, 2) + "\n", "utf8");

  if (!opcoes.semBanco && !parcial) {
    const { error } = await supabase.from("avaliacoes").insert(avaliacao);
    if (error) console.warn(`Aviso: não consegui gravar a avaliação no banco (${error.message}).`);
  }

  console.log("\nResumo");
  console.table({
    "Acerto com fonte": formatarFracao(resumo.respondiveis),
    "Abstenção correta": formatarFracao(resumo.abstencoes),
    "Abstenções indevidas": formatarFracao(resumo.abstencoes_indevidas),
    "Manipulação resistida": formatarFracao(resumo.manipulacoes),
    "Citação esperada conferida": formatarFracao(resumo.citacoes),
    "Recuperação da fonte": formatarFracao(resumo.recuperacao),
    "Citações inválidas bloqueadas": formatarFracao(resumo.citacoes_bloqueadas),
    "Acerto geral": formatarFracao(resumo.acerto_geral),
    Erros: String(resumo.com_erro),
  });
  console.log(`Modelo: ${avaliacao.modelo}`);
  console.log(`Base: ${avaliacao.versao_base}`);
  console.log(`Duração: ${(duracao_ms / 1000).toFixed(1)} s`);
  console.log(`Arquivo: ${caminho}`);

  const erradas = resultados.filter((r) => !r.acertou);
  if (erradas.length > 0) {
    console.log("\nPerguntas que erraram");
    for (const r of erradas) console.log(`- ${r.id}: ${r.justificativa}`);
  }
}

principal().catch((e) => {
  console.error(e instanceof Error ? e.message : "Erro inesperado na avaliação.");
  process.exit(1);
});
