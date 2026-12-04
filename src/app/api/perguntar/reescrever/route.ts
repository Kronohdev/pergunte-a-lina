import { MENSAGENS, MENSAGENS_ERRO, type RespostaReescrita } from "../../../../lib/contratos";
import { lerConfigDeepseek } from "../../../../lib/env";
import { obterSupabase, supabaseConfigurado } from "../../../../lib/supabase/servidor";
import { extrairIp, hashIp, verificarLimiteChave } from "../../../../lib/api/persistencia";
import { criarFonteSupabase } from "../../../../lib/nucleo/recuperacao";
import { erroApi, json } from "../../../../lib/assessor/http";
import { obterSessaoDemo } from "../../../../lib/assessor/sessao-demo";
import {
  ErroReescrita,
  LIMITES_REESCRITA,
  MENSAGENS_REESCRITA,
  reescrever,
  validarPedidoReescrita,
} from "../../../../lib/opcoes/reescrever";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** "Explicar mais simples / mais detalhado": reescreve o texto mantendo as citações, que são reconferidas na base. */
export async function POST(req: Request) {
  const sessao = obterSessaoDemo(req.headers);
  try {
    const config = lerConfigDeepseek();
    if (!supabaseConfigurado() || config === null) {
      console.error(!supabaseConfigurado() ? MENSAGENS.SUPABASE_AUSENTE : MENSAGENS.DEEPSEEK_AUSENTE);
      return erroApi(503, MENSAGENS_ERRO.CONFIGURACAO, "configuracao_ausente", sessao);
    }

    const texto = await req.text();
    if (Buffer.byteLength(texto, "utf8") > LIMITES_REESCRITA.CORPO_MAX_BYTES) {
      return erroApi(400, MENSAGENS_ERRO.CORPO_GRANDE, "entrada_invalida", sessao);
    }
    let corpo: unknown;
    try {
      corpo = JSON.parse(texto);
    } catch {
      return erroApi(400, MENSAGENS_REESCRITA.PEDIDO_INVALIDO, "entrada_invalida", sessao);
    }
    const v = validarPedidoReescrita(corpo);
    if (!v.ok) return erroApi(400, v.erro, "entrada_invalida", sessao);

    const sb = obterSupabase();
    const ipHash = hashIp(extrairIp(req.headers));
    for (const [chave, max, janela] of [
      [`reescrever:ip:${ipHash}`, LIMITES_REESCRITA.RATE_IP_LIMITE, LIMITES_REESCRITA.RATE_IP_JANELA_S],
      ["reescrever:global", LIMITES_REESCRITA.RATE_GLOBAL_LIMITE, LIMITES_REESCRITA.RATE_GLOBAL_JANELA_S],
    ] as const) {
      const r = await verificarLimiteChave(sb, chave, max, janela);
      if (!r.permitido) {
        const s = Math.max(1, Math.ceil((Date.parse(r.reinicia_em) - Date.now()) / 1000) || 1);
        return erroApi(429, MENSAGENS_ERRO.LIMITE_IP, "limite_excedido", sessao, { "Retry-After": String(s) });
      }
    }

    const resposta: RespostaReescrita = await reescrever(v.pedido, {
      fonte: criarFonteSupabase(sb, { sessaoDemo: sessao.etiqueta }),
      config,
    });
    return json(resposta, sessao);
  } catch (e) {
    if (e instanceof ErroReescrita) {
      return erroApi(e.status, e.message, e.status === 400 ? "entrada_invalida" : "servico_indisponivel", sessao);
    }
    console.error("erro em /api/perguntar/reescrever: " + (e instanceof Error ? e.message : "desconhecido"));
    return erroApi(500, MENSAGENS_ERRO.INTERNO, "erro_interno", sessao);
  }
}
