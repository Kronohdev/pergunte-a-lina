import { LIMITES_FEEDBACK, ErroFeedback, MENSAGENS_FEEDBACK, registrarFeedback, validarPedidoFeedback } from "../../../lib/opcoes/feedback";
import { MENSAGENS_ERRO } from "../../../lib/contratos";
import { erroApi, json, prepararContexto } from "../../../lib/assessor/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** "Ajudou?": só a sessão que fez a pergunta avalia. "nao_ajudou" encaminha a pergunta à fila. */
export async function POST(req: Request) {
  const ctx = await prepararContexto(req, {
    chave: "feedback",
    maximo: LIMITES_FEEDBACK.RATE_LIMITE,
    janela: LIMITES_FEEDBACK.RATE_JANELA_S,
  });
  if (!ctx.ok) return ctx.resposta;
  try {
    const texto = await req.text();
    if (Buffer.byteLength(texto, "utf8") > LIMITES_FEEDBACK.CORPO_MAX_BYTES) {
      return erroApi(400, MENSAGENS_FEEDBACK.PEDIDO_INVALIDO, "entrada_invalida", ctx.sessao);
    }
    let corpo: unknown;
    try {
      corpo = JSON.parse(texto);
    } catch {
      return erroApi(400, MENSAGENS_FEEDBACK.PEDIDO_INVALIDO, "entrada_invalida", ctx.sessao);
    }
    const pedido = validarPedidoFeedback(corpo);
    if (!pedido) return erroApi(400, MENSAGENS_FEEDBACK.PEDIDO_INVALIDO, "entrada_invalida", ctx.sessao);
    return json(await registrarFeedback(ctx.sb, ctx.sessao.etiqueta, pedido), ctx.sessao);
  } catch (e) {
    if (e instanceof ErroFeedback && e.status !== 500) {
      return erroApi(e.status, e.message, "entrada_invalida", ctx.sessao);
    }
    if (!(e instanceof ErroFeedback)) {
      console.error("erro em /api/feedback: " + (e instanceof Error ? e.message : "desconhecido"));
    }
    return erroApi(500, MENSAGENS_ERRO.INTERNO, "erro_interno", ctx.sessao);
  }
}
