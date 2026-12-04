import { LIMITES, LIMITES_ASSESSOR, MENSAGENS_ASSESSOR, type AcaoAssessor } from "../contratos";
import { dataValida } from "../api/validar-pedido";
import { detectarInjecao } from "../nucleo/injecao";

export type ResultadoAcao = { ok: true; acao: AcaoAssessor } | { ok: false; erro: string };

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function idValido(id: unknown): id is string {
  return typeof id === "string" && REGEX_UUID.test(id);
}

export function limparTexto(t: string): string {
  return t.replace(CONTROLE, "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function tamanho(t: string): number {
  return [...t].length;
}

/** Valida o corpo do POST /api/assessor/fila. Textos passam pelo detector de injeção. */
export function validarAcao(corpo: unknown): ResultadoAcao {
  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) {
    return { ok: false, erro: MENSAGENS_ASSESSOR.CORPO_INVALIDO };
  }
  const c = corpo as Record<string, unknown>;

  if (c.acao === "restaurar") return { ok: true, acao: { acao: "restaurar" } };
  if (c.acao !== "responder" && c.acao !== "descartar") return { ok: false, erro: MENSAGENS_ASSESSOR.CORPO_INVALIDO };

  if (!idValido(c.id)) return { ok: false, erro: MENSAGENS_ASSESSOR.NAO_ENCONTRADA };
  const id = c.id.toLowerCase();

  if (c.acao === "descartar") return { ok: true, acao: { acao: "descartar", id } };

  if (typeof c.resposta !== "string") return { ok: false, erro: MENSAGENS_ASSESSOR.RESPOSTA_CURTA };
  const resposta = limparTexto(c.resposta);
  if (tamanho(resposta) < LIMITES_ASSESSOR.RESPOSTA_MIN_CARACTERES) {
    return { ok: false, erro: MENSAGENS_ASSESSOR.RESPOSTA_CURTA };
  }
  if (tamanho(resposta) > LIMITES_ASSESSOR.RESPOSTA_MAX_CARACTERES) {
    return { ok: false, erro: MENSAGENS_ASSESSOR.RESPOSTA_LONGA };
  }
  if (detectarInjecao(resposta).suspeita) return { ok: false, erro: MENSAGENS_ASSESSOR.INJECAO };

  let promover: { titulo: string; vigencia_inicio: string } | null = null;
  if (c.promover !== undefined && c.promover !== null && c.promover !== false) {
    if (typeof c.promover !== "object" || Array.isArray(c.promover)) {
      return { ok: false, erro: MENSAGENS_ASSESSOR.CORPO_INVALIDO };
    }
    const p = c.promover as Record<string, unknown>;
    const titulo = typeof p.titulo === "string" ? limparTexto(p.titulo).replace(/\s+/g, " ") : "";
    if (
      tamanho(titulo) < LIMITES_ASSESSOR.TITULO_MIN_CARACTERES ||
      tamanho(titulo) > LIMITES_ASSESSOR.TITULO_MAX_CARACTERES
    ) {
      return { ok: false, erro: MENSAGENS_ASSESSOR.TITULO_INVALIDO };
    }
    if (detectarInjecao(titulo).suspeita) return { ok: false, erro: MENSAGENS_ASSESSOR.INJECAO };
    const data = p.vigencia_inicio;
    if (typeof data !== "string" || !dataValida(data) || data < LIMITES.DATA_MIN || data > LIMITES.DATA_MAX) {
      return { ok: false, erro: MENSAGENS_ASSESSOR.DATA_INVALIDA };
    }
    promover = { titulo, vigencia_inicio: data };
  }

  return { ok: true, acao: { acao: "responder", id, resposta, promover } };
}
