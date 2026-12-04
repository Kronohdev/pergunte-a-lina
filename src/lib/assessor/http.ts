import "server-only";
import { NextResponse } from "next/server";
import { MENSAGENS, MENSAGENS_ERRO, type CodigoErro, type ErroApi } from "../contratos";
import { extrairIp, hashIp, verificarLimiteChave } from "../api/persistencia";
import { obterSupabase, supabaseConfigurado } from "../supabase/servidor";
import { ErroFila } from "./fila";
import { obterSessaoDemo, type SessaoDemo } from "./sessao-demo";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Resposta JSON sem cache, que grava o cookie da sessão de demo quando ele acabou de nascer. */
export function json(corpo: unknown, sessao: SessaoDemo | null, status = 200, extra: Record<string, string> = {}) {
  const r = NextResponse.json(corpo, { status, headers: { "Cache-Control": "no-store", ...extra } });
  if (sessao?.setCookie) r.headers.append("Set-Cookie", sessao.setCookie);
  return r;
}

export function erroApi(
  status: number,
  mensagem: string,
  codigo: CodigoErro,
  sessao: SessaoDemo | null,
  extra: Record<string, string> = {},
) {
  const corpo: ErroApi = { erro: mensagem, codigo };
  return json(corpo, sessao, status, extra);
}

export type Contexto =
  | { ok: true; sb: SupabaseClient; sessao: SessaoDemo }
  | { ok: false; resposta: Response };

/** Supabase + sessão + rate limit por IP. */
export async function prepararContexto(
  req: Request,
  limite: { chave: string; maximo: number; janela: number },
): Promise<Contexto> {
  const sessao = obterSessaoDemo(req.headers);
  if (!supabaseConfigurado()) {
    console.error(MENSAGENS.SUPABASE_AUSENTE);
    return { ok: false, resposta: erroApi(503, MENSAGENS_ERRO.CONFIGURACAO, "configuracao_ausente", sessao) };
  }
  const sb = obterSupabase();
  const ipHash = hashIp(extrairIp(req.headers));
  const r = await verificarLimiteChave(sb, `${limite.chave}:ip:${ipHash}`, limite.maximo, limite.janela);
  if (!r.permitido) {
    const segundos = Math.max(1, Math.ceil((Date.parse(r.reinicia_em) - Date.now()) / 1000) || 1);
    return {
      ok: false,
      resposta: erroApi(429, MENSAGENS_ERRO.LIMITE_IP, "limite_excedido", sessao, { "Retry-After": String(segundos) }),
    };
  }
  return { ok: true, sb, sessao };
}

export function tratarErro(e: unknown, sessao: SessaoDemo | null, rota: string) {
  if (e instanceof ErroFila && e.status !== 500) return erroApi(e.status, e.message, "entrada_invalida", sessao);
  if (!(e instanceof ErroFila)) console.error(`erro em ${rota}: ` + (e instanceof Error ? e.message : "desconhecido"));
  return erroApi(500, MENSAGENS_ERRO.INTERNO, "erro_interno", sessao);
}
