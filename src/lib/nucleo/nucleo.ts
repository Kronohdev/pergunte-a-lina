import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FAMILIAS_POSE_COFRINHO,
  PASSOS_EQUIPE,
  TEXTOS_LINA,
  formatarDataBR,
  type Acao,
  type Citacao,
  type ConfigDeepseek,
  type DataISO,
  type DocumentoManifesto,
  type EtapaResposta,
  type EventoPergunta,
  type IdPassoEquipe,
  type PassoEquipe,
  type FonteBusca,
  type ItemRecuperado,
  type MensagemChat,
  type PoseLina,
  type ResultadoNucleo,
  type ResultadoRecuperacao,
  type SaidaModelo,
  type SinaisSeguranca,
} from "../contratos";
import { gerarSaida } from "./deepseek";
import { detectarInjecao } from "./injecao";
import { montarMensagens } from "./prompt";
import { criarFonteSupabase, recuperarItens } from "./recuperacao";
import { decidirResultado, verificarCitacoes, type Decisao } from "./verificacao";

export interface EntradaNucleo {
  pergunta: string;
  dataReferencia: string;
  sobreposicao?: ReadonlyMap<string, string>;
  /** Progresso em tempo real dos 5 passos da equipe (usado pelo fluxo NDJSON da rota). */
  aoEvento?: (e: EventoPergunta) => void;
}

export interface DependenciasNucleo {
  fonte: FonteBusca;
  gerar(mensagens: MensagemChat[]): Promise<{ saida: SaidaModelo; modelo: string }>;
  relogio?: () => number;
}

export function criarDependenciasPadrao(
  supabase: SupabaseClient,
  deepseek: ConfigDeepseek,
  /** Etiqueta da sessão de demonstração: inclui as FAQs promovidas por ela (só para ela). */
  sessaoDemo?: string | null,
): DependenciasNucleo {
  return { fonte: criarFonteSupabase(supabase, { sessaoDemo }), gerar: (m) => gerarSaida(m, deepseek) };
}

export function escolherPose(acao: Acao, citacoes: Citacao[], itens: ItemRecuperado[]): PoseLina {
  if (acao === "abster_e_encaminhar") return "alerta";
  if (acao === "manter_fontes") return "bracos-cruzados";
  const cofrinho = citacoes.some((c) => {
    const item = itens.find((i) => i.documento_id === c.documento_id);
    return item !== undefined && FAMILIAS_POSE_COFRINHO.includes(item.familia);
  });
  return cofrinho ? "cofrinho" : "explicando";
}

export function calcularAviso(
  citacoes: Citacao[],
  documentos: DocumentoManifesto[],
  dataReferencia: string,
): string | null {
  for (const c of citacoes) {
    const doc = documentos.find((d) => d.id === c.documento_id);
    if (!doc) continue;
    const futuras = documentos
      .filter((d) => d.familia === doc.familia && d.vigencia_inicio > dataReferencia)
      .sort((a, b) => (a.vigencia_inicio < b.vigencia_inicio ? -1 : a.vigencia_inicio > b.vigencia_inicio ? 1 : 0));
    const v = futuras[0];
    if (v) {
      return (
        `A versão ${v.versao} deste documento passa a valer em ${formatarDataBR(v.vigencia_inicio)}` +
        (v.resumo_mudancas ? `. O que muda: ${v.resumo_mudancas}` : ".")
      );
    }
  }
  return null;
}

function mensagemDe(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export async function executarNucleo(
  entrada: EntradaNucleo,
  deps: DependenciasNucleo,
): Promise<ResultadoNucleo> {
  const relogio = deps.relogio ?? (() => performance.now());
  const t0 = relogio();
  const { pergunta } = entrada;
  const dataReferencia: DataISO = entrada.dataReferencia;
  let erro: string | null = null;

  // Passos da equipe: cada um mede o próprio tempo e avisa quem estiver ouvindo.
  const equipe = new Map<IdPassoEquipe, PassoEquipe>();
  const inicios = new Map<IdPassoEquipe, number>();
  const emitir = (e: EventoPergunta) => {
    try {
      entrada.aoEvento?.(e);
    } catch {
      // ouvinte com problema (ex.: conexão fechada) não pode derrubar a pergunta
    }
  };
  const comecar = (passo: IdPassoEquipe) => {
    inicios.set(passo, relogio());
    emitir({ tipo: "passo", passo, estado: "comecou" });
  };
  const terminar = (passo: IdPassoEquipe, ok: boolean, detalhe: string | null) => {
    const resultado: PassoEquipe = {
      id: passo,
      ok,
      duracao_ms: Math.max(0, Math.round(relogio() - (inicios.get(passo) ?? relogio()))),
      detalhe,
    };
    equipe.set(passo, resultado);
    emitir({ tipo: "passo", passo, estado: "terminou", resultado });
  };

  // guarda e calendario começam juntos
  comecar("guarda");
  comecar("calendario");
  const sinaisPergunta = detectarInjecao(pergunta);
  terminar("guarda", true, sinaisPergunta.suspeita ? "tentativa de mudar as regras" : "nada suspeito");

  let r: ResultadoRecuperacao | null = null;
  try {
    r = await recuperarItens({ pergunta, dataReferencia, sobreposicao: entrada.sobreposicao }, deps.fonte, (p) => {
      terminar("calendario", true, `${p.total_documentos} documentos, ${p.vigentes} vigentes em ${formatarDataBR(dataReferencia)}`);
      comecar("busca");
    });
  } catch (e) {
    erro = "busca: " + mensagemDe(e);
  }
  // Falha antes do fim da filtragem: o calendário não terminou.
  if (!equipe.has("calendario")) terminar("calendario", false, "não consegui consultar os documentos");
  if (!inicios.has("busca")) comecar("busca");
  {
    const n = r?.itens.filter((i) => i.origem_busca === "busca").length ?? 0;
    terminar(
      "busca",
      r !== null,
      r === null ? "falhou" : r.sem_resultado ? "nenhum trecho específico" : n === 1 ? "1 trecho" : `${n} trechos`,
    );
  }
  const fimBusca = relogio();
  const duracaoBusca = fimBusca - t0;

  const sinaisDocumentos: SinaisSeguranca["documentos"] = [];
  for (const item of r?.itens ?? []) {
    const s = detectarInjecao(item.texto);
    if (s.suspeita) sinaisDocumentos.push({ documento_id: item.documento_id, numero: item.numero, sinais: s.sinais });
  }

  let saida: SaidaModelo | null = null;
  let modelo: string | null = null;
  comecar("redatora");
  if (r !== null && r.itens.length > 0) {
    try {
      const mensagens = montarMensagens({ pergunta, dataReferencia, itens: r.itens, documentos: r.documentos });
      const g = await deps.gerar(mensagens);
      saida = g.saida;
      modelo = g.modelo;
    } catch (e) {
      erro = ("geracao: " + mensagemDe(e)).slice(0, 200);
      saida = null;
    }
    terminar("redatora", saida !== null, saida !== null ? "resposta escrita" : "falhou");
  } else {
    terminar("redatora", r !== null, r === null ? "não chamada (sem busca)" : "não chamada (sem trechos)");
  }

  comecar("conferente");
  const verificacao = verificarCitacoes(saida?.citacoes ?? [], {
    itens: r?.itens ?? [],
    documentos: r?.documentos ?? [],
    dataReferencia,
  });
  const fimConferencia = relogio();
  const duracaoConferencia = fimConferencia - fimBusca;

  let decisao: Decisao;
  if (r !== null && r.itens.length === 0) {
    decisao = {
      acao: "abster_e_encaminhar",
      texto: TEXTOS_LINA.SEM_DOCUMENTOS,
      citacoes: [],
      motivo_encaminhamento: "sem_evidencia",
    };
  } else {
    decisao = decidirResultado(saida, verificacao);
  }

  const pose = escolherPose(decisao.acao, decisao.citacoes, r?.itens ?? []);
  const aviso = calcularAviso(decisao.citacoes, r?.documentos ?? [], dataReferencia);

  let detalheBusca: string;
  if (r === null) detalheBusca = "Não consegui consultar a base";
  else if (r.sem_resultado) detalheBusca = "Nenhum trecho específico; usei os itens gerais da base";
  else {
    const n = r.itens.filter((i) => i.origem_busca === "busca").length;
    detalheBusca = n === 1 ? "1 trecho encontrado" : `${n} trechos encontrados`;
  }

  let detalheConf: string;
  if (verificacao.status === "conferida") {
    detalheConf =
      verificacao.total === 1
        ? "1 de 1 citação conferida"
        : `${verificacao.validas} de ${verificacao.total} citações conferidas`;
  } else if (verificacao.status === "bloqueada") {
    detalheConf =
      decisao.acao === "abster_e_encaminhar"
        ? "A fonte não conferiu; encaminhando para uma pessoa"
        : "Citação descartada por não conferir";
  } else {
    detalheConf = "Sem citação para conferir";
  }

  terminar("conferente", verificacao.status !== "bloqueada" && saida !== null, detalheConf);

  const etapas: EtapaResposta[] = [
    {
      id: "buscando",
      rotulo: `Buscando nos documentos vigentes em ${formatarDataBR(dataReferencia)}`,
      detalhe: detalheBusca,
      ok: r !== null,
      duracao_ms: Math.round(duracaoBusca),
    },
    {
      id: "conferindo_fonte",
      rotulo: "Conferindo a fonte",
      detalhe: detalheConf,
      ok: verificacao.status !== "bloqueada" && saida !== null,
      duracao_ms: Math.round(duracaoConferencia),
    },
  ];

  const sinais: SinaisSeguranca = {
    pergunta: sinaisPergunta,
    documentos: sinaisDocumentos,
    modelo_sinalizou: saida?.tentativa_manipulacao ?? false,
    origem_modelo: saida?.origem_manipulacao ?? null,
    verificacao,
    modo_busca: r?.modo ?? null,
  };

  return {
    acao: decisao.acao,
    texto: decisao.texto,
    citacoes: decisao.citacoes,
    data_referencia: dataReferencia,
    pose,
    motivo_encaminhamento: decisao.motivo_encaminhamento,
    aviso,
    etapas,
    equipe: PASSOS_EQUIPE.map((id) => equipe.get(id) as PassoEquipe),
    verificacao,
    sinais,
    manipulacao_detectada: sinaisPergunta.suspeita || sinaisDocumentos.length > 0 || sinais.modelo_sinalizou,
    acao_modelo: saida?.acao ?? null,
    itens_recuperados: r?.itens ?? [],
    modo_busca: r?.modo ?? null,
    modelo,
    latencia_ms: Math.round(relogio() - t0),
    erro,
  };
}
