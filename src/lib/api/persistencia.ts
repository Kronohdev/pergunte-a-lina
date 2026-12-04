import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  LIMITES,
  VARIAVEIS_AMBIENTE,
  protocoloDaFila,
  type MotivoEncaminhamento,
  type ResultadoNucleo,
  type ResultadoRateLimit,
} from "../contratos";

export function extrairIp(headers: Headers): string {
  const encaminhado = headers.get("x-forwarded-for");
  if (encaminhado) {
    const primeiro = encaminhado.split(",")[0]?.trim();
    if (primeiro) return primeiro;
  }
  return headers.get("x-real-ip")?.trim() || "desconhecido";
}

export function hashIp(ip: string, sal?: string): string {
  const s = sal ?? (process.env[VARIAVEIS_AMBIENTE.IP_HASH_SAL]?.trim() || "pergunte-a-lina");
  return createHash("sha256").update(`${s}:${ip}`).digest("hex").slice(0, 32);
}

export type ResultadoLimites =
  | { permitido: true }
  | { permitido: false; escopo: "ip" | "global"; reinicia_em: string };

async function registrarRequisicao(
  supabase: SupabaseClient,
  chave: string,
  limite: number,
  janela: number,
): Promise<ResultadoRateLimit | null> {
  const { data, error } = await supabase.rpc("registrar_requisicao", {
    p_chave: chave,
    p_limite: limite,
    p_janela_segundos: janela,
  });
  const linha = Array.isArray(data) ? (data[0] as ResultadoRateLimit | undefined) : undefined;
  if (error || !linha) {
    console.error("rate limit indisponível: " + (error?.message ?? "resposta vazia"));
    return null;
  }
  return linha;
}

export async function verificarLimites(supabase: SupabaseClient, ipHash: string): Promise<ResultadoLimites> {
  const ip = await registrarRequisicao(supabase, `perguntar:ip:${ipHash}`, LIMITES.RATE_IP_LIMITE, LIMITES.RATE_IP_JANELA_S);
  if (ip && ip.permitido === false) return { permitido: false, escopo: "ip", reinicia_em: ip.reinicia_em };
  const global = await registrarRequisicao(supabase, "perguntar:global", LIMITES.RATE_GLOBAL_LIMITE, LIMITES.RATE_GLOBAL_JANELA_S);
  if (global && global.permitido === false) {
    return { permitido: false, escopo: "global", reinicia_em: global.reinicia_em };
  }
  return { permitido: true };
}

/** Rate limit de uma chave só (usado pelo painel do assessor). Sem Supabase de rate limit, deixa passar. */
export async function verificarLimiteChave(
  supabase: SupabaseClient,
  chave: string,
  limite: number,
  janela: number,
): Promise<ResultadoLimites> {
  const r = await registrarRequisicao(supabase, chave, limite, janela);
  if (r && r.permitido === false) return { permitido: false, escopo: "ip", reinicia_em: r.reinicia_em };
  return { permitido: true };
}

export async function registrarPergunta(
  supabase: SupabaseClient,
  dados: {
    /** Opcional: permite gerar o id antes (e gravar depois da resposta, com after()). */
    id?: string;
    pergunta: string;
    data_referencia: string;
    sessao: string | null;
    ip_hash: string | null;
    resultado: ResultadoNucleo;
  },
): Promise<string | null> {
  const r = dados.resultado;
  const status = r.verificacao.status;
  const { data, error } = await supabase
    .from("perguntas_log")
    .insert({
      ...(dados.id ? { id: dados.id } : {}),
      origem: "chat",
      sessao: dados.sessao,
      ip_hash: dados.ip_hash,
      pergunta: dados.pergunta,
      data_referencia: dados.data_referencia,
      acao: r.acao,
      resposta: r.texto,
      citacoes: r.citacoes,
      itens_recuperados: r.itens_recuperados.map((i) => i.item_id),
      citacao_verificada: status === "conferida" ? true : status === "bloqueada" ? false : null,
      modelo: r.modelo,
      latencia_ms: r.latencia_ms,
      sinais_seguranca: r.sinais,
      erro: r.erro,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("falha ao registrar pergunta: " + (error?.message ?? "sem retorno"));
    return null;
  }
  return data.id as string;
}

export async function criarEntradaFila(
  supabase: SupabaseClient,
  dados: {
    pergunta_id: string | null;
    pergunta: string;
    data_referencia: string;
    motivo: MotivoEncaminhamento;
  },
): Promise<{ id: string; protocolo: string } | null> {
  const { data, error } = await supabase
    .from("fila_humana")
    .insert({
      pergunta_id: dados.pergunta_id,
      pergunta: dados.pergunta,
      data_referencia: dados.data_referencia,
      motivo: dados.motivo,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("falha ao criar entrada na fila: " + (error?.message ?? "sem retorno"));
    return null;
  }
  const id = data.id as string;
  return { id, protocolo: protocoloDaFila(id) };
}
