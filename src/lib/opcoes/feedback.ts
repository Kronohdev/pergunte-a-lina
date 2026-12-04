import type { SupabaseClient } from "@supabase/supabase-js";
import {
  VALORES_FEEDBACK,
  protocoloDaFila,
  type PedidoFeedback,
  type RespostaFeedback,
  type ResumoFeedback,
} from "../contratos";
import { criarEntradaFila } from "../api/persistencia";

export const LIMITES_FEEDBACK = {
  CORPO_MAX_BYTES: 500,
  RATE_LIMITE: 30,
  RATE_JANELA_S: 60,
} as const;

export const MENSAGENS_FEEDBACK = {
  PEDIDO_INVALIDO: "Não entendi sua avaliação. Tente de novo.",
  NAO_ENCONTRADA: "Não achei essa resposta para avaliar. Ela pode ter sido enviada de outro navegador.",
  NAO_PERMITIDO: "Só quem fez a pergunta pode avaliar essa resposta.",
  FALHA: "Não consegui registrar sua avaliação agora. Tente de novo em instantes.",
} as const;

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ErroFeedback extends Error {
  constructor(
    mensagem: string,
    readonly status: 400 | 403 | 404 | 500,
  ) {
    super(mensagem);
  }
}

export function validarPedidoFeedback(corpo: unknown): PedidoFeedback | null {
  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) return null;
  const c = corpo as Record<string, unknown>;
  if (typeof c.pergunta_id !== "string" || !REGEX_UUID.test(c.pergunta_id)) return null;
  if (!(VALORES_FEEDBACK as readonly unknown[]).includes(c.valor)) return null;
  return { pergunta_id: c.pergunta_id.toLowerCase(), valor: c.valor as PedidoFeedback["valor"] };
}

interface LinhaLog {
  id: string;
  sessao: string | null;
  pergunta: string;
  data_referencia: string;
  sinais_seguranca: Record<string, unknown> | null;
}

const dormir = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function lerLog(sb: SupabaseClient, id: string): Promise<LinhaLog | null> {
  const { data, error } = await sb
    .from("perguntas_log")
    .select("id, sessao, pergunta, data_referencia, sinais_seguranca")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("feedback/ler: " + error.message);
    throw new ErroFeedback(MENSAGENS_FEEDBACK.FALHA, 500);
  }
  return (data as LinhaLog | null) ?? null;
}

/** Registra o "ajudou?" nos sinais do log e, se não ajudou, encaminha a pergunta à fila (sem duplicar). */
export async function registrarFeedback(
  sb: SupabaseClient,
  etiqueta: string,
  pedido: PedidoFeedback,
  agora = new Date(),
  espera = dormir,
): Promise<RespostaFeedback> {
  let log = await lerLog(sb, pedido.pergunta_id);
  if (!log) {
    // O chat grava o log logo depois de responder; dá um instante para ele aparecer.
    await espera(800);
    log = await lerLog(sb, pedido.pergunta_id);
  }
  if (!log) throw new ErroFeedback(MENSAGENS_FEEDBACK.NAO_ENCONTRADA, 404);
  if (log.sessao !== etiqueta) throw new ErroFeedback(MENSAGENS_FEEDBACK.NAO_PERMITIDO, 403);

  const sinais = {
    ...(log.sinais_seguranca && typeof log.sinais_seguranca === "object" ? log.sinais_seguranca : {}),
    feedback: pedido.valor,
    feedback_em: agora.toISOString(),
  };
  const up = await sb.from("perguntas_log").update({ sinais_seguranca: sinais }).eq("id", log.id);
  if (up.error) {
    console.error("feedback/gravar: " + up.error.message);
    throw new ErroFeedback(MENSAGENS_FEEDBACK.FALHA, 500);
  }
  if (pedido.valor !== "nao_ajudou") return { ok: true, encaminhamento: null };

  const existente = await sb.from("fila_humana").select("id").eq("pergunta_id", log.id).limit(1);
  if (existente.error) {
    console.error("feedback/fila: " + existente.error.message);
    throw new ErroFeedback(MENSAGENS_FEEDBACK.FALHA, 500);
  }
  const jaNaFila = (existente.data as { id: string }[] | null)?.[0];
  if (jaNaFila) {
    return { ok: true, encaminhamento: { fila_id: jaNaFila.id, protocolo: protocoloDaFila(jaNaFila.id) } };
  }
  const fila = await criarEntradaFila(sb, {
    pergunta_id: log.id,
    pergunta: log.pergunta,
    data_referencia: log.data_referencia,
    motivo: "pedido_usuario",
  });
  if (!fila) throw new ErroFeedback(MENSAGENS_FEEDBACK.FALHA, 500);
  return { ok: true, encaminhamento: { fila_id: fila.id, protocolo: fila.protocolo } };
}

/**
 * Conta "ajudou" e "nao_ajudou" dos sinais do log (todas as sessões, só números).
 * Devolve undefined se a leitura falhar: o painel não pode quebrar por causa disso.
 */
export async function resumirFeedback(sb: SupabaseClient): Promise<ResumoFeedback | undefined> {
  try {
    const contar = async (valor: string) => {
      const { count, error } = await sb
        .from("perguntas_log")
        .select("id", { count: "exact", head: true })
        .eq("sinais_seguranca->>feedback", valor);
      if (error) throw new Error(error.message);
      return count ?? 0;
    };
    const [ajudou, nao_ajudou] = await Promise.all([contar("ajudou"), contar("nao_ajudou")]);
    return { ajudou, nao_ajudou };
  } catch (e) {
    console.error("feedback/resumo: " + (e instanceof Error ? e.message : "falha desconhecida"));
    return undefined;
  }
}
