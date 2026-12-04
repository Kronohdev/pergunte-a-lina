import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PREFIXO_DOC_FAQ_DEMO,
  dataReferenciaValida,
  familiaDoDocumentoId,
  formatarDataBR,
  type DataISO,
  type DocumentoManifesto,
  type ItemParseado,
  type RespostaComparacao,
  type VersaoItemComparada,
} from "../contratos";
import { carregarCorpusLocal } from "../corpus/carregar";
import { estaVigente } from "../corpus/vigencia";
import { prefixoFaqDaSessao } from "../assessor/sessao-demo";

export const MENSAGENS_COMPARAR = {
  PARAMETROS: "Não entendi o pedido. Informe o documento, o número do item e a data.",
  NAO_ENCONTRADO: "Não achei esse item nos documentos da base.",
  INDISPONIVEL: "Não consegui comparar as versões agora. Tente de novo em instantes.",
} as const;

export const REGEX_ID_DOCUMENTO = /^[a-z0-9][a-z0-9-]{0,80}$/;
export const REGEX_NUMERO_ITEM = /^\d{1,3}(\.\d{1,3}){0,2}$/;

export interface VersaoComItens {
  doc: DocumentoManifesto;
  itens: Pick<ItemParseado, "numero" | "titulo" | "texto">[];
}

const mesmoTexto = (a: string | null, b: string | null) =>
  a !== null && b !== null && a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

/** Frase curta e determinística sobre o que mudou no item entre as versões (ou null). */
export function resumirMudancas(versoes: VersaoItemComparada[]): string | null {
  if (versoes.length < 2) return null;
  const mudancas: { indice: number; criou: boolean }[] = [];
  for (let i = 1; i < versoes.length; i++) {
    const antes = versoes[i - 1].texto;
    const agora = versoes[i].texto;
    if (antes === null && agora === null) continue;
    if (!mesmoTexto(antes, agora)) mudancas.push({ indice: i, criou: antes === null && agora !== null });
  }
  if (mudancas.length === 0) return "Este item não mudou entre as versões.";

  const vigente = versoes.findIndex((v) => v.vigente_na_data);
  if (vigente < 0) return null;
  const frase = (m: { indice: number; criou: boolean }, futura: boolean): string => {
    const v = versoes[m.indice];
    const data = formatarDataBR(v.vigencia_inicio);
    const o = m.criou ? "passou a existir" : "mudou";
    if (futura) return `Este item ${m.criou ? "passa a existir" : "muda"} na versão ${v.versao}, a partir de ${data}.`;
    return `Este item ${o} na versão ${v.versao}, que vale desde ${data}.`;
  };

  const passadas = mudancas.filter((m) => m.indice <= vigente);
  const futuras = mudancas.filter((m) => m.indice > vigente);
  const partes: string[] = [];
  if (passadas.length > 0) {
    partes.push(frase(passadas[passadas.length - 1], false));
    if (futuras.length > 0) {
      const v = versoes[futuras[0].indice];
      partes.push(`Há outra mudança na versão ${v.versao}, a partir de ${formatarDataBR(v.vigencia_inicio)}.`);
    }
  } else if (futuras.length > 0) {
    partes.push(frase(futuras[0], true));
  }
  return partes.length > 0 ? partes.join(" ") : null;
}

/** Monta a comparação de um item entre todas as versões da família. null se nenhuma versão tem o item. */
export function montarComparacao(
  familia: string,
  versoes: VersaoComItens[],
  numeroItem: string,
  data: DataISO,
): RespostaComparacao | null {
  const ordenadas = [...versoes].sort((a, b) => a.doc.vigencia_inicio.localeCompare(b.doc.vigencia_inicio));
  const linhas: VersaoItemComparada[] = ordenadas.map(({ doc, itens }) => {
    const item = itens.find((i) => i.numero === numeroItem) ?? null;
    return {
      documento_id: doc.id,
      versao: doc.versao,
      titulo_documento: doc.titulo,
      vigencia_inicio: doc.vigencia_inicio,
      vigencia_fim: doc.vigencia_fim,
      numero_item: numeroItem,
      titulo_item: item?.titulo ?? null,
      texto: item?.texto ?? null,
      vigente_na_data: estaVigente(doc, data),
    };
  });
  if (!linhas.some((l) => l.texto !== null)) return null;
  return { familia, numero_item: numeroItem, data_referencia: data, versoes: linhas, resumo: resumirMudancas(linhas) };
}

export class ErroComparacao extends Error {
  constructor(
    mensagem: string,
    readonly status: 400 | 404 | 500,
  ) {
    super(mensagem);
  }
}

const CAMPOS_DOC = "id, arquivo, familia, tipo, titulo, versao, vigencia_inicio, vigencia_fim, substitui, resumo_mudancas";

function paraDoc(l: Record<string, string | null>): DocumentoManifesto {
  return {
    id: l.id as string,
    arquivo: l.arquivo ?? `${l.id}.md`,
    familia: l.familia as string,
    tipo: l.tipo as DocumentoManifesto["tipo"],
    titulo: l.titulo as string,
    versao: l.versao as string,
    vigencia_inicio: l.vigencia_inicio as string,
    vigencia_fim: l.vigencia_fim ?? null,
    substitui: l.substitui ?? null,
    resumo_mudancas: l.resumo_mudancas ?? null,
  };
}

async function versoesDoBanco(sb: SupabaseClient, documentoId: string): Promise<{ familia: string; versoes: VersaoComItens[] } | null> {
  const { data: base, error } = await sb.from("documentos").select("familia").eq("id", documentoId).maybeSingle();
  if (error) throw new Error("comparar/documento: " + error.message);
  if (!base) return null;
  const familia = (base as { familia: string }).familia;
  const { data: docs, error: e2 } = await sb.from("documentos").select(CAMPOS_DOC).eq("familia", familia);
  if (e2) throw new Error("comparar/familia: " + e2.message);
  const lista = ((docs ?? []) as unknown as Record<string, string | null>[]).map(paraDoc);
  const { data: itens, error: e3 } = await sb
    .from("itens")
    .select("documento_id, numero, titulo, texto")
    .in("documento_id", lista.map((d) => d.id));
  if (e3) throw new Error("comparar/itens: " + e3.message);
  const todos = (itens ?? []) as { documento_id: string; numero: string; titulo: string; texto: string }[];
  return { familia, versoes: lista.map((doc) => ({ doc, itens: todos.filter((i) => i.documento_id === doc.id) })) };
}

async function versoesLocais(documentoId: string): Promise<{ familia: string; versoes: VersaoComItens[] } | null> {
  const { documentos } = await carregarCorpusLocal();
  const doc = documentos.find((d) => d.id === documentoId);
  if (!doc) return null;
  return {
    familia: doc.familia,
    versoes: documentos.filter((d) => d.familia === doc.familia).map((d) => ({ doc: d, itens: d.itens })),
  };
}

export interface EntradaComparacao {
  documento_id: unknown;
  item: unknown;
  data: unknown;
  /** Data de hoje, usada quando `data` não vem. */
  hoje: DataISO;
  /** Etiqueta da sessão de demo (cookie): só ela enxerga as próprias FAQs. */
  sessaoDemo: string;
  /** Sem cliente, usa o corpus local (testes e desenvolvimento sem banco). */
  supabase: SupabaseClient | null;
}

export async function compararVersoes(e: EntradaComparacao): Promise<RespostaComparacao> {
  if (typeof e.documento_id !== "string" || !REGEX_ID_DOCUMENTO.test(e.documento_id)) {
    throw new ErroComparacao(MENSAGENS_COMPARAR.PARAMETROS, 400);
  }
  if (typeof e.item !== "string" || !REGEX_NUMERO_ITEM.test(e.item)) {
    throw new ErroComparacao(MENSAGENS_COMPARAR.PARAMETROS, 400);
  }
  let data = e.hoje;
  if (e.data !== null && e.data !== undefined && e.data !== "") {
    if (!dataReferenciaValida(e.data)) throw new ErroComparacao(MENSAGENS_COMPARAR.PARAMETROS, 400);
    data = e.data;
  }

  const ehFaqDemo = e.documento_id.startsWith(PREFIXO_DOC_FAQ_DEMO);
  // FAQ de demonstração de outra sessão não existe para quem pergunta.
  if (ehFaqDemo && !e.documento_id.startsWith(prefixoFaqDaSessao(e.sessaoDemo))) {
    throw new ErroComparacao(MENSAGENS_COMPARAR.NAO_ENCONTRADO, 404);
  }

  let fonte: { familia: string; versoes: VersaoComItens[] } | null;
  try {
    fonte = e.supabase ? await versoesDoBanco(e.supabase, e.documento_id) : await versoesLocais(e.documento_id);
  } catch (erro) {
    console.error("comparar: " + (erro instanceof Error ? erro.message : "falha desconhecida"));
    throw new ErroComparacao(MENSAGENS_COMPARAR.INDISPONIVEL, 500);
  }
  if (!fonte) throw new ErroComparacao(MENSAGENS_COMPARAR.NAO_ENCONTRADO, 404);
  const familia = ehFaqDemo ? "faq-demo" : familiaDoDocumentoId(fonte.familia);
  const r = montarComparacao(familia, fonte.versoes, e.item, data);
  if (!r) throw new ErroComparacao(MENSAGENS_COMPARAR.NAO_ENCONTRADO, 404);
  return r;
}
