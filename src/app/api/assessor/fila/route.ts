import {
  LIMITES_ASSESSOR,
  MENSAGENS_ASSESSOR,
  type RespostaAcaoAssessor,
  type RespostaFilaAssessor,
} from "../../../../lib/contratos";
import { executarAcao, listarComExemplos } from "../../../../lib/assessor/fila";
import { erroApi, json, prepararContexto, tratarErro } from "../../../../lib/assessor/http";
import { validarAcao } from "../../../../lib/assessor/validar";
import { resumirFeedback } from "../../../../lib/opcoes/feedback";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Fila da sessão de demonstração: exemplos fictícios + perguntas que este navegador mandou. */
export async function GET(req: Request) {
  const ctx = await prepararContexto(req, {
    chave: "assessor:ler",
    maximo: LIMITES_ASSESSOR.RATE_LEITURA_LIMITE,
    janela: LIMITES_ASSESSOR.RATE_LEITURA_JANELA_S,
  });
  if (!ctx.ok) return ctx.resposta;
  try {
    const [entradas, feedback] = await Promise.all([
      listarComExemplos(ctx.sb, ctx.sessao.etiqueta),
      resumirFeedback(ctx.sb),
    ]);
    const corpo: RespostaFilaAssessor = { entradas, ...(feedback ? { feedback } : {}) };
    return json(corpo, ctx.sessao);
  } catch (e) {
    return tratarErro(e, ctx.sessao, "GET /api/assessor/fila");
  }
}

/** Responder, promover a FAQ (só para esta sessão), descartar ou restaurar a demo. */
export async function POST(req: Request) {
  const ctx = await prepararContexto(req, {
    chave: "assessor:acao",
    maximo: LIMITES_ASSESSOR.RATE_ACAO_LIMITE,
    janela: LIMITES_ASSESSOR.RATE_ACAO_JANELA_S,
  });
  if (!ctx.ok) return ctx.resposta;
  try {
    const texto = await req.text();
    if (Buffer.byteLength(texto, "utf8") > LIMITES_ASSESSOR.CORPO_MAX_BYTES) {
      return erroApi(400, MENSAGENS_ASSESSOR.RESPOSTA_LONGA, "entrada_invalida", ctx.sessao);
    }
    let corpo: unknown;
    try {
      corpo = JSON.parse(texto);
    } catch {
      return erroApi(400, MENSAGENS_ASSESSOR.CORPO_INVALIDO, "entrada_invalida", ctx.sessao);
    }
    const v = validarAcao(corpo);
    if (!v.ok) return erroApi(400, v.erro, "entrada_invalida", ctx.sessao);
    const resposta: RespostaAcaoAssessor = { ok: true, entradas: await executarAcao(ctx.sb, ctx.sessao.etiqueta, v.acao) };
    return json(resposta, ctx.sessao);
  } catch (e) {
    return tratarErro(e, ctx.sessao, "POST /api/assessor/fila");
  }
}
