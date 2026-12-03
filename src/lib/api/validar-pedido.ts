import { FUSO_PADRAO, LIMITES, MENSAGENS_ERRO, REGEX_DATA_ISO } from "../contratos";

export type ResultadoValidacao =
  | { ok: true; pergunta: string; data_referencia: string; sessao: string | null }
  | { ok: false; erro: string };

export function hojeEmFuso(agora?: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_PADRAO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora ?? new Date());
}

export function dataValida(data: string): boolean {
  if (!REGEX_DATA_ISO.test(data)) return false;
  const d = new Date(data + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === data;
}

const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const SESSAO = /^[A-Za-z0-9_-]{8,64}$/;

export function validarPedido(corpo: unknown, hoje: string): ResultadoValidacao {
  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) {
    return { ok: false, erro: MENSAGENS_ERRO.CORPO_INVALIDO };
  }
  const c = corpo as Record<string, unknown>;
  if (typeof c.pergunta !== "string") return { ok: false, erro: MENSAGENS_ERRO.PERGUNTA_AUSENTE };

  const pergunta = c.pergunta.replace(CONTROLE, "").replace(/\r\n?/g, "\n").trim();
  if (pergunta === "") return { ok: false, erro: MENSAGENS_ERRO.PERGUNTA_AUSENTE };
  const tamanho = [...pergunta].length;
  if (tamanho < LIMITES.PERGUNTA_MIN_CARACTERES) return { ok: false, erro: MENSAGENS_ERRO.PERGUNTA_CURTA };
  if (tamanho > LIMITES.PERGUNTA_MAX_CARACTERES) return { ok: false, erro: MENSAGENS_ERRO.PERGUNTA_LONGA };

  let data = hoje;
  const bruta = c.data_referencia;
  if (bruta !== undefined && bruta !== null && bruta !== "") {
    if (
      typeof bruta !== "string" ||
      !dataValida(bruta) ||
      bruta < LIMITES.DATA_MIN ||
      bruta > LIMITES.DATA_MAX
    ) {
      return { ok: false, erro: MENSAGENS_ERRO.DATA_INVALIDA };
    }
    data = bruta;
  }

  const sessao = typeof c.sessao === "string" && SESSAO.test(c.sessao) ? c.sessao : null;
  return { ok: true, pergunta, data_referencia: data, sessao };
}
