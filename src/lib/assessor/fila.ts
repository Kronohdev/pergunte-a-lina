import type { SupabaseClient } from "@supabase/supabase-js";
import {
  LIMITES_ASSESSOR,
  MENSAGENS_ASSESSOR,
  MODELO_SEMENTE_DEMO,
  PREFIXO_DOC_FAQ_DEMO,
  TEXTOS_ENCAMINHAMENTO,
  type AcaoAssessor,
  type EntradaFilaPainel,
  type FaqPromovida,
  type MotivoEncaminhamento,
  type RespostaEquipe,
  type StatusFila,
} from "../contratos";
import { hojeEmFuso } from "../api/validar-pedido";
import { SEMENTE_FILA } from "./semente";
import { novoIdFaqDemo, prefixoFaqDaSessao } from "./sessao-demo";

/** Erro esperado (vira 4xx com mensagem amigável). */
export class ErroFila extends Error {
  constructor(
    message: string,
    readonly status: 404 | 409 | 500,
  ) {
    super(message);
  }
}

export const TITULO_DOC_FAQ_DEMO = "FAQ da equipe (demonstração) — FICTÍCIO";

const CAMPOS_FILA =
  "id, criado_em, pergunta_id, pergunta, data_referencia, motivo, status, resposta_assessor, respondido_em, " +
  "item_promovido_id, demo, perguntas_log!inner(sessao, resposta), " +
  "itens(id, documento_id, numero, titulo, texto, documentos(versao, vigencia_inicio))";

interface LinhaFila {
  id: string;
  criado_em: string;
  pergunta_id: string | null;
  pergunta: string;
  data_referencia: string;
  motivo: MotivoEncaminhamento;
  status: StatusFila;
  resposta_assessor: string | null;
  respondido_em: string | null;
  item_promovido_id: number | null;
  demo: boolean;
  perguntas_log: { sessao: string | null; resposta: string | null } | null;
  itens: {
    id: number;
    documento_id: string;
    numero: string;
    titulo: string;
    texto: string;
    documentos: { versao: string; vigencia_inicio: string } | null;
  } | null;
}

function paraFaq(l: LinhaFila): FaqPromovida | null {
  const i = l.itens;
  if (!i) return null;
  return {
    item_id: Number(i.id),
    documento_id: i.documento_id,
    numero: i.numero,
    titulo: i.titulo,
    texto: i.texto,
    versao: i.documentos?.versao ?? "1.0",
    vigencia_inicio: i.documentos?.vigencia_inicio ?? l.data_referencia,
  };
}

export function paraEntradaPainel(l: LinhaFila): EntradaFilaPainel {
  return {
    id: l.id,
    criado_em: l.criado_em,
    pergunta_id: l.pergunta_id,
    pergunta: l.pergunta,
    data_referencia: l.data_referencia,
    motivo: l.motivo,
    status: l.status,
    resposta_assessor: l.resposta_assessor,
    respondido_em: l.respondido_em,
    item_promovido_id: l.item_promovido_id === null ? null : Number(l.item_promovido_id),
    demo: l.demo,
    resposta_lina:
      l.perguntas_log?.resposta?.trim() ||
      (TEXTOS_ENCAMINHAMENTO[l.motivo] ?? TEXTOS_ENCAMINHAMENTO.erro_interno).frase,
    faq: paraFaq(l),
  };
}

function falha(contexto: string, error: { message: string } | null): never {
  console.error(`assessor/${contexto}: ${error?.message ?? "sem retorno"}`);
  throw new ErroFila("Algo deu errado do nosso lado. Tente de novo em instantes.", 500);
}

/** Todas as entradas da sessão (exemplos + perguntas que ela mandou), mais novas primeiro. */
export async function listarFila(sb: SupabaseClient, etiqueta: string): Promise<EntradaFilaPainel[]> {
  const { data, error } = await sb
    .from("fila_humana")
    .select(CAMPOS_FILA)
    .eq("perguntas_log.sessao", etiqueta)
    .order("criado_em", { ascending: false })
    .limit(100);
  if (error) falha("listar", error);
  return ((data ?? []) as unknown as LinhaFila[]).map(paraEntradaPainel);
}

/** Apaga exemplos e FAQs de demonstração antigos (de qualquer sessão). */
export async function limparDemoAntiga(sb: SupabaseClient, agora = Date.now()): Promise<void> {
  const corte = new Date(agora - LIMITES_ASSESSOR.DEMO_TTL_HORAS * 3600_000).toISOString();
  // A fila primeiro (ela aponta para o log e para o item); logs e FAQs em paralelo depois.
  const r1 = await sb.from("fila_humana").delete().eq("demo", true).lt("criado_em", corte);
  const [r2, r3] = await Promise.all([
    sb.from("perguntas_log").delete().eq("modelo", MODELO_SEMENTE_DEMO).lt("criado_em", corte),
    sb.from("documentos").delete().like("id", `${PREFIXO_DOC_FAQ_DEMO}%`).lt("criado_em", corte),
  ]);
  for (const r of [r1, r2, r3]) if (r.error) console.error("assessor/limpeza: " + r.error.message);
}

async function apagarExemplos(sb: SupabaseClient, entradas: EntradaFilaPainel[]): Promise<void> {
  const demo = entradas.filter((e) => e.demo);
  if (demo.length === 0) return;
  const del = await sb.from("fila_humana").delete().in("id", demo.map((e) => e.id));
  if (del.error) falha("apagar exemplos", del.error);
  const logs = demo.map((e) => e.pergunta_id).filter((x): x is string => x !== null);
  if (logs.length > 0) {
    const r = await sb.from("perguntas_log").delete().in("id", logs).eq("modelo", MODELO_SEMENTE_DEMO);
    if (r.error) console.error("assessor/apagar logs: " + r.error.message);
  }
}

async function semear(sb: SupabaseClient, etiqueta: string, agora: number): Promise<void> {
  const linhas = SEMENTE_FILA.map((s) => {
    const criado = agora - s.minutos_atras * 60_000;
    return {
      log_id: crypto.randomUUID(),
      s,
      criado_em: new Date(criado).toISOString(),
      data_referencia: hojeEmFuso(new Date(criado)),
      respondido_em:
        s.respondida_apos_min === null ? null : new Date(criado + s.respondida_apos_min * 60_000).toISOString(),
    };
  });
  const logs = await sb.from("perguntas_log").insert(
    linhas.map((l) => ({
      id: l.log_id,
      criado_em: l.criado_em,
      origem: "chat",
      sessao: etiqueta,
      pergunta: l.s.pergunta,
      data_referencia: l.data_referencia,
      acao: "abster_e_encaminhar",
      resposta: (TEXTOS_ENCAMINHAMENTO[l.s.motivo] ?? TEXTOS_ENCAMINHAMENTO.erro_interno).frase,
      modelo: MODELO_SEMENTE_DEMO,
      sinais_seguranca: { demo: true },
    })),
  );
  if (logs.error) falha("semear logs", logs.error);
  const fila = await sb.from("fila_humana").insert(
    linhas.map((l) => ({
      criado_em: l.criado_em,
      pergunta_id: l.log_id,
      pergunta: l.s.pergunta,
      data_referencia: l.data_referencia,
      motivo: l.s.motivo,
      status: l.s.status,
      resposta_assessor: l.s.resposta_assessor,
      respondido_em: l.respondido_em,
      demo: true,
    })),
  );
  if (fila.error) falha("semear fila", fila.error);
}

/** Lista a fila da sessão, recriando os exemplos fictícios se faltarem. */
export async function listarComExemplos(
  sb: SupabaseClient,
  etiqueta: string,
  agora = Date.now(),
): Promise<EntradaFilaPainel[]> {
  const entradas = await listarFila(sb, etiqueta);
  if (entradas.filter((e) => e.demo).length === SEMENTE_FILA.length) return entradas;
  await limparDemoAntiga(sb, agora);
  await apagarExemplos(sb, entradas);
  await semear(sb, etiqueta, agora);
  return listarFila(sb, etiqueta);
}

/** Volta a demo da sessão ao estado inicial: FAQs da sessão somem, exemplos são recriados, perguntas voltam a esperar. */
export async function restaurarDemo(sb: SupabaseClient, etiqueta: string, agora = Date.now()) {
  const docs = await sb.from("documentos").delete().like("id", `${prefixoFaqDaSessao(etiqueta)}%`);
  if (docs.error) falha("restaurar faq", docs.error);
  const entradas = await listarFila(sb, etiqueta);
  await apagarExemplos(sb, entradas);
  const proprias = entradas.filter((e) => !e.demo).map((e) => e.id);
  if (proprias.length > 0) {
    const up = await sb
      .from("fila_humana")
      .update({ status: "pendente", resposta_assessor: null, respondido_em: null, item_promovido_id: null })
      .in("id", proprias);
    if (up.error) falha("restaurar perguntas", up.error);
  }
  await limparDemoAntiga(sb, agora);
  await semear(sb, etiqueta, agora);
  return listarFila(sb, etiqueta);
}

async function lerDaSessao(sb: SupabaseClient, etiqueta: string, id: string): Promise<EntradaFilaPainel> {
  const { data, error } = await sb
    .from("fila_humana")
    .select(CAMPOS_FILA)
    .eq("id", id)
    .eq("perguntas_log.sessao", etiqueta)
    .maybeSingle();
  if (error) falha("ler", error);
  if (!data) throw new ErroFila(MENSAGENS_ASSESSOR.NAO_ENCONTRADA, 404);
  return paraEntradaPainel(data as unknown as LinhaFila);
}

/** Cria o documento + item da FAQ (só para esta sessão). Devolve o id do item. */
async function criarFaq(
  sb: SupabaseClient,
  etiqueta: string,
  dados: { titulo: string; texto: string; vigencia_inicio: string },
): Promise<number> {
  const docId = novoIdFaqDemo(etiqueta);
  const doc = await sb.from("documentos").insert({
    id: docId,
    familia: docId,
    tipo: "faq",
    titulo: TITULO_DOC_FAQ_DEMO,
    versao: "1.0",
    arquivo: null,
    vigencia_inicio: dados.vigencia_inicio,
    vigencia_fim: null,
    substitui: null,
    resumo_mudancas: null,
    origem: "faq_promovida",
  });
  if (doc.error) falha("criar documento", doc.error);
  const item = await sb
    .from("itens")
    .insert({ documento_id: docId, numero: "1", titulo: dados.titulo, texto: dados.texto })
    .select("id")
    .single();
  if (item.error || !item.data) {
    await sb.from("documentos").delete().eq("id", docId);
    falha("criar item", item.error);
  }
  return Number(item.data.id);
}

export async function executarAcao(
  sb: SupabaseClient,
  etiqueta: string,
  acao: AcaoAssessor,
): Promise<EntradaFilaPainel[]> {
  if (acao.acao === "restaurar") return restaurarDemo(sb, etiqueta);

  const entrada = await lerDaSessao(sb, etiqueta, acao.id);

  if (acao.acao === "descartar") {
    if (entrada.status !== "pendente") throw new ErroFila(MENSAGENS_ASSESSOR.JA_FECHADA, 409);
    const up = await sb.from("fila_humana").update({ status: "descartada" }).eq("id", entrada.id).eq("status", "pendente");
    if (up.error) falha("descartar", up.error);
    return listarFila(sb, etiqueta);
  }

  if (entrada.status !== "pendente" && entrada.status !== "respondida") {
    throw new ErroFila(MENSAGENS_ASSESSOR.JA_FECHADA, 409);
  }
  const itemId = acao.promover
    ? await criarFaq(sb, etiqueta, {
        titulo: acao.promover.titulo,
        texto: acao.resposta,
        vigencia_inicio: acao.promover.vigencia_inicio,
      })
    : null;
  const up = await sb
    .from("fila_humana")
    .update({
      status: itemId !== null ? "promovida" : "respondida",
      resposta_assessor: acao.resposta,
      respondido_em: new Date().toISOString(),
      ...(itemId !== null ? { item_promovido_id: itemId } : {}),
    })
    .eq("id", entrada.id)
    .in("status", ["pendente", "respondida"]);
  if (up.error) falha("responder", up.error);
  return listarFila(sb, etiqueta);
}

/** O que a equipe respondeu a uma pergunta desta sessão (bilhete do chat). */
export async function lerRespostaEquipe(sb: SupabaseClient, etiqueta: string, id: string): Promise<RespostaEquipe> {
  const e = await lerDaSessao(sb, etiqueta, id);
  return {
    status: e.status,
    resposta_assessor: e.status === "respondida" || e.status === "promovida" ? e.resposta_assessor : null,
    respondido_em: e.respondido_em,
    faq: e.faq ? { documento_id: e.faq.documento_id, numero: e.faq.numero } : null,
  };
}
