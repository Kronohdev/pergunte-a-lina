import { ESTADOS_LINA, type CorMassa, type EstadoLina, type PoseLina } from "@/lib/contratos";

export type AnimacaoLina = "nenhuma" | "flutuar" | "acenar" | "respirar" | "balancar";

export interface ConfigEstadoLina {
  /** null = mantém a pose atual (ouvindo, tema). */
  pose: PoseLina | null;
  /** null = estado sem palco (painéis). */
  corPalco: CorMassa | null;
  ociosa: AnimacaoLina;
  /** Texto da sobrelinha do palco. */
  sobrelinha: string | null;
  /** Balão do palco; "{tema}" e "{fonte}" são substituídos por quem usa. */
  legenda: string | null;
}

const LEGENDA_OUVINDO = "Estou ouvindo. Quando você enviar, eu procuro nos documentos e confiro o trecho.";
const LEGENDA_TEMA = "Parece que é sobre {tema}.";

/** Tabela 5.1 do brief v2 (mais o estado "limite"). */
export const CONFIG_ESTADOS: Record<EstadoLina, ConfigEstadoLina> = {
  boas_vindas: {
    pose: "ola", corPalco: "pessego", ociosa: "respirar", sobrelinha: "OLÁ",
    legenda: "Oi! Pergunte sobre resgate, taxas, cadastro, aportes ou beneficiários.",
  },
  ouvindo: { pose: null, corPalco: "pessego", ociosa: "respirar", sobrelinha: "OUVINDO VOCÊ", legenda: LEGENDA_OUVINDO },
  tema: { pose: null, corPalco: "pessego", ociosa: "respirar", sobrelinha: "OUVINDO VOCÊ", legenda: LEGENDA_TEMA },
  tema_valores: { pose: "cofrinho", corPalco: "pessego", ociosa: "respirar", sobrelinha: "OUVINDO VOCÊ", legenda: LEGENDA_TEMA },
  tema_versao: {
    pose: "comparando", corPalco: "ceu", ociosa: "respirar", sobrelinha: "OUVINDO VOCÊ",
    legenda: "Vou olhar qual versão valia na data escolhida.",
  },
  tema_recomendacao: {
    pose: "alerta", corPalco: "lilas", ociosa: "nenhuma", sobrelinha: "OUVINDO VOCÊ",
    legenda: "Eu explico as regras, mas não digo se vale a pena investir.",
  },
  tema_manipulacao: {
    pose: "bracos-cruzados", corPalco: "framboesa-claro", ociosa: "nenhuma", sobrelinha: "OUVINDO VOCÊ",
    legenda: "Hmm. Eu sigo só os documentos oficiais.",
  },
  buscando: { pose: "pensando", corPalco: "manteiga", ociosa: "balancar", sobrelinha: "PROCURANDO", legenda: "Procurando nos documentos…" },
  conferindo: { pose: "pensando", corPalco: "manteiga", ociosa: "balancar", sobrelinha: "CONFERINDO", legenda: "Conferindo o trecho na fonte…" },
  respondido: {
    pose: "explicando", corPalco: "menta", ociosa: "respirar", sobrelinha: "RESPONDIDO COM FONTE",
    legenda: "Respondi com base no {fonte}.",
  },
  encaminhado: {
    pose: "alerta", corPalco: "lilas", ociosa: "respirar", sobrelinha: "ENCAMINHADO",
    legenda: "Essa eu não sei com certeza. Chamei uma pessoa.",
  },
  recusado: {
    pose: "bracos-cruzados", corPalco: "framboesa-claro", ociosa: "respirar", sobrelinha: "INSTRUÇÃO RECUSADA",
    legenda: "Eu sigo só os documentos oficiais.",
  },
  erro: {
    pose: "alerta", corPalco: "creme", ociosa: "nenhuma", sobrelinha: "ALGO DEU ERRADO",
    legenda: "Tive um problema. Vamos tentar de novo?",
  },
  limite: {
    pose: "alerta", corPalco: "lilas", ociosa: "nenhuma", sobrelinha: "UM MINUTINHO",
    legenda: "Muitas perguntas seguidas. Espere um minutinho e tente de novo.",
  },
  documento: { pose: "explicando", corPalco: null, ociosa: "nenhuma", sobrelinha: null, legenda: null },
  linha_do_tempo: { pose: "comparando", corPalco: null, ociosa: "respirar", sobrelinha: null, legenda: null },
  avaliacao_rodando: { pose: "pensando", corPalco: null, ociosa: "balancar", sobrelinha: null, legenda: null },
  avaliacao_aprovada: { pose: "comemorando", corPalco: null, ociosa: "respirar", sobrelinha: null, legenda: null },
  avaliacao_com_falhas: {
    pose: "explicando", corPalco: null, ociosa: "respirar", sobrelinha: null,
    legenda: "Erro também aparece aqui. Assim você sabe até onde confiar.",
  },
  assessor: { pose: "prancheta", corPalco: null, ociosa: "respirar", sobrelinha: null, legenda: null },
  seguranca_ok: { pose: "bracos-cruzados", corPalco: null, ociosa: "respirar", sobrelinha: null, legenda: null },
  seguranca_incidente: { pose: "alerta", corPalco: null, ociosa: "respirar", sobrelinha: null, legenda: null },
};

/** Todos os estados do contrato, na ordem (útil para listar/iterar). */
export const ESTADOS_CONFIGURADOS: readonly EstadoLina[] = ESTADOS_LINA;

export function poseDoEstado(estado: EstadoLina, poseAtual: PoseLina, poseResposta?: PoseLina): PoseLina {
  const pose = CONFIG_ESTADOS[estado].pose;
  if (pose === null) return poseAtual;
  if (estado === "respondido" && poseResposta) return poseResposta;
  return pose;
}
