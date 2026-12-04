import { createHash, randomBytes } from "node:crypto";
import { COOKIE_SESSAO_DEMO, LIMITES_ASSESSOR, PREFIXO_DOC_FAQ_DEMO } from "../contratos";

/**
 * Sessão de demonstração: cookie anônimo httpOnly gerado no servidor.
 * O mesmo navegador (todas as abas) manda o mesmo cookie para /api/perguntar e /api/assessor.
 */

const REGEX_COOKIE = /^[a-f0-9]{32}$/;
const REGEX_ETIQUETA = /^[a-f0-9]{16}$/;

export interface SessaoDemo {
  /** Valor do cookie (segredo da sessão; nunca vai para o banco nem para URLs). */
  cookie: string;
  /** Hash curto do cookie: gravado no banco e usado no id das FAQs da sessão. */
  etiqueta: string;
  /** Cabeçalho Set-Cookie a devolver quando o cookie acabou de ser criado; senão null. */
  setCookie: string | null;
}

export function lerCookie(cabecalho: string | null, nome: string): string | null {
  if (!cabecalho) return null;
  for (const parte of cabecalho.split(";")) {
    const i = parte.indexOf("=");
    if (i < 0) continue;
    if (parte.slice(0, i).trim() === nome) return parte.slice(i + 1).trim();
  }
  return null;
}

export function etiquetaDaSessao(cookie: string): string {
  return createHash("sha256").update(`lina-demo:${cookie}`).digest("hex").slice(0, 16);
}

export function etiquetaValida(etiqueta: string | null | undefined): etiqueta is string {
  return typeof etiqueta === "string" && REGEX_ETIQUETA.test(etiqueta);
}

export function montarSetCookie(valor: string, seguro: boolean): string {
  return [
    `${COOKIE_SESSAO_DEMO}=${valor}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${LIMITES_ASSESSOR.COOKIE_MAX_IDADE_S}`,
    ...(seguro ? ["Secure"] : []),
  ].join("; ");
}

/** Lê o cookie da sessão de demo; se ausente ou inválido, cria um novo (e devolve o Set-Cookie). */
export function obterSessaoDemo(headers: Headers, seguro = process.env.NODE_ENV === "production"): SessaoDemo {
  const atual = lerCookie(headers.get("cookie"), COOKIE_SESSAO_DEMO);
  if (atual && REGEX_COOKIE.test(atual)) {
    return { cookie: atual, etiqueta: etiquetaDaSessao(atual), setCookie: null };
  }
  const novo = randomBytes(16).toString("hex");
  return { cookie: novo, etiqueta: etiquetaDaSessao(novo), setCookie: montarSetCookie(novo, seguro) };
}

/** Prefixo dos documentos de FAQ desta sessão. */
export function prefixoFaqDaSessao(etiqueta: string): string {
  return `${PREFIXO_DOC_FAQ_DEMO}${etiqueta}-`;
}

export function novoIdFaqDemo(etiqueta: string): string {
  return prefixoFaqDaSessao(etiqueta) + randomBytes(4).toString("hex");
}

/** true se o documento é FAQ de demonstração (de qualquer sessão). */
export function ehDocFaqDemo(documentoId: string): boolean {
  return documentoId.startsWith(PREFIXO_DOC_FAQ_DEMO);
}
