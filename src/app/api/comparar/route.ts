import { NextResponse } from "next/server";
import { MENSAGENS_ERRO, PREFIXO_DOC_FAQ_DEMO, type CodigoErro, type ErroApi } from "../../../lib/contratos";
import { obterSupabase, supabaseConfigurado } from "../../../lib/supabase/servidor";
import { hojeEmFuso } from "../../../lib/api/validar-pedido";
import { obterSessaoDemo } from "../../../lib/assessor/sessao-demo";
import { ErroComparacao, compararVersoes } from "../../../lib/opcoes/comparar";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function erro(status: number, mensagem: string, codigo: CodigoErro) {
  const corpo: ErroApi = { erro: mensagem, codigo };
  return NextResponse.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
}

/** "E se fosse em outra data?": o mesmo item em todas as versões da família. Sem LLM. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const documentoId = p.get("documento_id");
  // FAQ de demonstração depende do cookie da sessão: não pode ir para cache público.
  const privado = documentoId?.startsWith(PREFIXO_DOC_FAQ_DEMO) ?? false;
  const sessao = obterSessaoDemo(req.headers);
  try {
    const resposta = await compararVersoes({
      documento_id: documentoId,
      item: p.get("item"),
      data: p.get("data"),
      hoje: hojeEmFuso(),
      sessaoDemo: sessao.etiqueta,
      supabase: supabaseConfigurado() ? obterSupabase() : null,
    });
    const r = NextResponse.json(resposta, {
      headers: { "Cache-Control": privado ? "no-store" : "public, max-age=60, s-maxage=300" },
    });
    if (privado && sessao.setCookie) r.headers.append("Set-Cookie", sessao.setCookie);
    return r;
  } catch (e) {
    if (e instanceof ErroComparacao) {
      return erro(e.status, e.message, e.status === 500 ? "erro_interno" : "entrada_invalida");
    }
    console.error("erro em /api/comparar: " + (e instanceof Error ? e.message : "desconhecido"));
    return erro(500, MENSAGENS_ERRO.INTERNO, "erro_interno");
  }
}
