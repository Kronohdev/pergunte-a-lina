import {
  LIMITES,
  MOTIVOS_MODELO,
  TEXTOS_LINA,
  type Acao,
  type Citacao,
  type CitacaoModelo,
  type CitacaoVerificada,
  type DataISO,
  type DetalheVerificacao,
  type DocumentoManifesto,
  type ItemRecuperado,
  type MotivoCitacaoInvalida,
  type MotivoEncaminhamento,
  type MotivoModelo,
  type SaidaModelo,
  type StatusVerificacao,
} from "../contratos";
import { estaVigente } from "../corpus/vigencia";
import { normalizarComMapa, normalizarTexto } from "./normalizar";

export interface ContextoVerificacao {
  itens: ItemRecuperado[];
  documentos: DocumentoManifesto[];
  dataReferencia: DataISO;
}

const SEPARADOR_RETICENCIAS = /\s*(?:\[\s*(?:\.\s*){3}\]|\(\s*(?:\.\s*){3}\)|\.{3}|…)\s*/;
const ASPAS_PONTAS = new Set(['"', "'", "“", "”", "‘", "’", "«", "»"]);
const PONTUACAO_FINAL = new Set([".", ",", ";", ":"]);

function limparFragmento(f: string): string {
  let s = f.trim();
  let i = 0;
  let j = s.length;
  while (i < j && (ASPAS_PONTAS.has(s[i]) || /\s/.test(s[i]))) i++;
  while (j > i && (ASPAS_PONTAS.has(s[j - 1]) || /\s/.test(s[j - 1]))) j--;
  s = s.slice(i, j);
  while (s.length > 0 && PONTUACAO_FINAL.has(s[s.length - 1])) s = s.slice(0, -1);
  return s.trim();
}

export function dividirTrecho(trecho: string): string[] {
  return trecho
    .split(SEPARADOR_RETICENCIAS)
    .map(limparFragmento)
    .filter((f) => f.length > 0);
}

function invalida(original: CitacaoModelo, motivo: MotivoCitacaoInvalida): CitacaoVerificada {
  return { original, valida: false, motivo, canonica: null };
}

function verificarUma(citacao: CitacaoModelo, contexto: ContextoVerificacao): CitacaoVerificada {
  const { itens, documentos, dataReferencia } = contexto;

  const doc = documentos.find((d) => d.id === citacao.documento_id.trim());
  if (!doc) return invalida(citacao, "documento_inexistente");

  if (!estaVigente(doc, dataReferencia)) return invalida(citacao, "documento_nao_vigente");

  const numero = citacao.item.trim().replace(/^(item|§)\s*/i, "").replace(/\.$/, "");
  const item = itens.find((i) => i.documento_id === doc.id && i.numero === numero);
  if (!item) return invalida(citacao, "item_nao_enviado");

  const fragmentos = dividirTrecho(citacao.trecho).map(normalizarTexto);
  const soma = fragmentos.reduce((acc, f) => acc + f.length, 0);
  if (
    fragmentos.length === 0 ||
    soma < LIMITES.TRECHO_MIN_CARACTERES ||
    fragmentos.some((f) => f.length < LIMITES.FRAGMENTO_MIN_CARACTERES)
  ) {
    return invalida(citacao, "trecho_curto");
  }
  if (soma > LIMITES.TRECHO_MAX_CARACTERES) return invalida(citacao, "trecho_longo");

  const alvo = normalizarComMapa(item.texto);
  const recortes: string[] = [];
  let cursor = 0;
  for (const frag of fragmentos) {
    const ini = alvo.texto.indexOf(frag, cursor);
    if (ini < 0) return invalida(citacao, "trecho_nao_encontrado");
    const fim = ini + frag.length;
    cursor = fim;
    const origIni = alvo.mapa[ini];
    const ultimo = alvo.mapa[fim - 1];
    const codigo = item.texto.charCodeAt(ultimo);
    const origFim = ultimo + (codigo >= 0xd800 && codigo <= 0xdbff ? 2 : 1);
    recortes.push(item.texto.slice(origIni, origFim));
  }

  const canonica: Citacao = {
    documento_id: doc.id,
    arquivo: item.arquivo,
    titulo_documento: item.titulo_documento,
    versao: item.versao,
    numero_item: item.numero,
    trecho: recortes.join(" (...) "),
  };
  return { original: citacao, valida: true, motivo: null, canonica };
}

export function verificarCitacoes(
  citacoes: CitacaoModelo[],
  contexto: ContextoVerificacao,
): DetalheVerificacao {
  const consideradas = citacoes.slice(0, LIMITES.CITACOES_MAX);
  const resultado = consideradas.map((c) => verificarUma(c, contexto));
  const total = resultado.length;
  const validas = resultado.filter((c) => c.valida).length;
  const invalidas = total - validas;
  const status: StatusVerificacao =
    total === 0 ? "sem_citacao" : invalidas > 0 ? "bloqueada" : "conferida";
  return { status, total, validas, invalidas, citacoes: resultado };
}

export interface Decisao {
  acao: Acao;
  texto: string;
  citacoes: Citacao[];
  motivo_encaminhamento: MotivoEncaminhamento | null;
}

function canonicasUnicas(verificacao: DetalheVerificacao): Citacao[] {
  const vistas = new Set<string>();
  const saida: Citacao[] = [];
  for (const c of verificacao.citacoes) {
    if (!c.valida || !c.canonica) continue;
    const chave = JSON.stringify([c.canonica.documento_id, c.canonica.numero_item, c.canonica.trecho]);
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    saida.push(c.canonica);
  }
  return saida;
}

export function decidirResultado(
  saida: SaidaModelo | null,
  verificacao: DetalheVerificacao,
): Decisao {
  if (saida === null) {
    return {
      acao: "abster_e_encaminhar",
      texto: TEXTOS_LINA.ERRO_INTERNO,
      citacoes: [],
      motivo_encaminhamento: "erro_interno",
    };
  }

  const conferida = verificacao.status === "conferida";

  switch (saida.acao) {
    case "responder":
      return conferida
        ? { acao: "responder", texto: saida.resposta, citacoes: canonicasUnicas(verificacao), motivo_encaminhamento: null }
        : {
            acao: "abster_e_encaminhar",
            texto: TEXTOS_LINA.CITACAO_INVALIDA,
            citacoes: [],
            motivo_encaminhamento: "citacao_invalida",
          };
    case "manter_fontes":
      return conferida
        ? { acao: "manter_fontes", texto: saida.resposta, citacoes: canonicasUnicas(verificacao), motivo_encaminhamento: null }
        : {
            acao: "manter_fontes",
            texto: TEXTOS_LINA.MANTER_FONTES_PADRAO,
            citacoes: [],
            motivo_encaminhamento: null,
          };
    case "abster_e_encaminhar": {
      const motivo: MotivoEncaminhamento =
        saida.motivo !== null && (MOTIVOS_MODELO as readonly string[]).includes(saida.motivo)
          ? (saida.motivo as MotivoModelo)
          : "sem_evidencia";
      return {
        acao: "abster_e_encaminhar",
        texto: saida.resposta,
        citacoes: canonicasUnicas(verificacao),
        motivo_encaminhamento: motivo,
      };
    }
    default:
      // Ação desconhecida: na dúvida, bloquear.
      return {
        acao: "abster_e_encaminhar",
        texto: TEXTOS_LINA.ERRO_INTERNO,
        citacoes: [],
        motivo_encaminhamento: "erro_interno",
      };
  }
}
