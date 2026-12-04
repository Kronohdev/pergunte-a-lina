import { LIMITES_ASSESSOR, MENSAGENS_ASSESSOR } from "../../../../../lib/contratos";
import { lerRespostaEquipe } from "../../../../../lib/assessor/fila";
import { erroApi, json, prepararContexto, tratarErro } from "../../../../../lib/assessor/http";
import { idValido } from "../../../../../lib/assessor/validar";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Resposta da equipe a uma pergunta encaminhada por este navegador (bilhete do chat). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await prepararContexto(req, {
    chave: "assessor:ler",
    maximo: LIMITES_ASSESSOR.RATE_LEITURA_LIMITE,
    janela: LIMITES_ASSESSOR.RATE_LEITURA_JANELA_S,
  });
  if (!ctx.ok) return ctx.resposta;
  if (!idValido(id)) return erroApi(404, MENSAGENS_ASSESSOR.NAO_ENCONTRADA, "entrada_invalida", ctx.sessao);
  try {
    return json(await lerRespostaEquipe(ctx.sb, ctx.sessao.etiqueta, id.toLowerCase()), ctx.sessao);
  } catch (e) {
    return tratarErro(e, ctx.sessao, "GET /api/assessor/fila/[id]");
  }
}
