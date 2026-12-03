import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FAMILIAS_POSE_COFRINHO,
  TEXTOS_LINA,
  formatarDataBR,
  type Acao,
  type Citacao,
  type ConfigDeepseek,
  type DataISO,
  type DocumentoManifesto,
  type EtapaResposta,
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
}

export interface DependenciasNucleo {
  fonte: FonteBusca;
  gerar(mensagens: MensagemChat[]): Promise<{ saida: SaidaModelo; modelo: string }>;
  relogio?: () => number;
}

export function criarDependenciasPadrao(
  supabase: SupabaseClient,
  deepseek: ConfigDeepseek,
): DependenciasNucleo {
  return { fonte: criarFonteSupabase(supabase), gerar: (m) => gerarSaida(m, deepseek) };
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
  const sinaisPergunta = detectarInjecao(pergunta);
  let erro: string | null = null;

  let r: ResultadoRecuperacao | null = null;
  try {
    r = await recuperarItens({ pergunta, dataReferencia, sobreposicao: entrada.sobreposicao }, deps.fonte);
  } catch (e) {
    erro = "busca: " + mensagemDe(e);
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
  }

  const verificacao = verificarCitacoes(saida?.citacoes ?? [], {
    itens: r?.itens ?? [],
    documentos: r?.documentos ?? [],
    dataReferencia,
  });
  const duracaoConferencia = relogio() - fimBusca;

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
