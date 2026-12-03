import "server-only";
import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import manifestoJson from "../../../corpus/manifesto.json";
import {
  dataReferenciaValida,
  hojeEmFusoPadrao,
  situacaoNaData,
  tituloSemFicticio,
  type AlvoFonte,
  type AvaliacaoPublica,
  type DocumentoManifesto,
  type ItemParseado,
  type ManifestoCorpus,
  type MapaVigencias,
  type OrigemDocumento,
  type PaginaFonte,
  type ResultadoAvaliacao,
} from "../contratos";
import { carregarCorpusLocal } from "../corpus/carregar";
import { validarManifesto } from "../corpus/manifesto";
import { obterSupabase, supabaseConfigurado } from "../supabase/servidor";
import { paraAvaliacaoPublica } from "./avaliacao-publica";
import { localizarTrecho } from "./trecho";

let manifestoCache: ManifestoCorpus | null = null;

/** Manifesto do corpus, validado uma única vez. */
export function obterManifesto(): ManifestoCorpus {
  manifestoCache ??= validarManifesto(manifestoJson);
  return manifestoCache;
}

/** documento_id → vigência, para todos os documentos do manifesto. */
export function obterVigencias(): MapaVigencias {
  const mapa: MapaVigencias = {};
  for (const d of obterManifesto().documentos) {
    mapa[d.id] = {
      inicio: d.vigencia_inicio,
      fim: d.vigencia_fim,
      versao: d.versao,
      familia: d.familia,
      titulo: tituloSemFicticio(d.titulo),
    };
  }
  return mapa;
}

const CAMPOS_DOCUMENTO =
  "id, arquivo, familia, tipo, titulo, versao, vigencia_inicio, vigencia_fim, substitui, resumo_mudancas, origem";

type DocumentoComOrigem = DocumentoManifesto & { origem: OrigemDocumento };

interface FonteLida {
  documento: DocumentoComOrigem;
  cabecalho: string | null;
  itens: ItemParseado[];
  versoes: DocumentoManifesto[];
}

function paraManifesto(d: DocumentoManifesto): DocumentoManifesto {
  return {
    id: d.id,
    arquivo: d.arquivo,
    familia: d.familia,
    tipo: d.tipo,
    titulo: d.titulo,
    versao: d.versao,
    vigencia_inicio: d.vigencia_inicio,
    vigencia_fim: d.vigencia_fim,
    substitui: d.substitui,
    resumo_mudancas: d.resumo_mudancas,
  };
}

type LinhaDocumento = Omit<DocumentoComOrigem, "arquivo"> & { arquivo: string | null };

async function lerDoBanco(id: string): Promise<FonteLida | null> {
  try {
    const sb = obterSupabase();
    const { data: doc, error } = await sb
      .from("documentos")
      .select(CAMPOS_DOCUMENTO)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("paginas/fonte: " + error.message);
      return null;
    }
    if (!doc) return null;
    const linha = doc as unknown as LinhaDocumento;

    const { data: itens, error: erroItens } = await sb
      .from("itens")
      .select("numero, titulo, texto")
      .eq("documento_id", id);
    if (erroItens) {
      console.error("paginas/fonte: " + erroItens.message);
      return null;
    }
    const { data: versoes, error: erroVersoes } = await sb
      .from("documentos")
      .select(CAMPOS_DOCUMENTO)
      .eq("familia", linha.familia)
      .order("vigencia_inicio");
    if (erroVersoes) {
      console.error("paginas/fonte: " + erroVersoes.message);
      return null;
    }

    const comArquivo = (l: LinhaDocumento) => ({ ...l, arquivo: l.arquivo ?? `${l.id}.md` });
    return {
      documento: { ...paraManifesto(comArquivo(linha)), origem: linha.origem },
      cabecalho: null,
      itens: ((itens ?? []) as ItemParseado[]).map((i) => ({ numero: i.numero, titulo: i.titulo, texto: i.texto })),
      versoes: ((versoes ?? []) as unknown as LinhaDocumento[]).map((v) => paraManifesto(comArquivo(v))),
    };
  } catch (e) {
    console.error("paginas/fonte: " + (e instanceof Error ? e.message : "falha desconhecida"));
    return null;
  }
}

let corpusLocal: ReturnType<typeof carregarCorpusLocal> | null = null;

async function lerLocal(id: string): Promise<FonteLida | null> {
  corpusLocal ??= carregarCorpusLocal();
  let docs;
  try {
    docs = (await corpusLocal).documentos;
  } catch (e) {
    corpusLocal = null;
    console.error("paginas/fonte: " + (e instanceof Error ? e.message : "falha ao ler o corpus"));
    return null;
  }
  const doc = docs.find((d) => d.id === id);
  if (!doc) return null;
  const versoes = docs
    .filter((d) => d.familia === doc.familia)
    .sort((a, b) => a.vigencia_inicio.localeCompare(b.vigencia_inicio))
    .map(paraManifesto);
  return {
    documento: { ...paraManifesto(doc), origem: "corpus" },
    cabecalho: doc.cabecalho,
    itens: doc.itens,
    versoes,
  };
}

function compararNumero(a: string, b: string): number {
  const pa = a.split(".").map((s) => parseInt(s, 10));
  const pb = b.split(".").map((s) => parseInt(s, 10));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? -1;
    const y = pb[i] ?? -1;
    const nx = Number.isNaN(x) ? -1 : x;
    const ny = Number.isNaN(y) ? -1 : y;
    if (nx !== ny) return nx - ny;
  }
  return 0;
}

function ordenarItens(itens: ItemParseado[]): ItemParseado[] {
  // sort é estável: empate mantém a ordem original
  return [...itens].sort((a, b) => compararNumero(a.numero, b.numero));
}

async function obterPaginaFonteSemCache(
  documentoId: string,
  opcoes: { item?: string | null; trecho?: string | null; data?: string | null },
): Promise<PaginaFonte | null> {
  let id: string;
  try {
    id = decodeURIComponent(documentoId).trim();
  } catch {
    return null;
  }
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(id)) return null;

  const data = dataReferenciaValida(opcoes.data) ? opcoes.data : hojeEmFusoPadrao();

  let fonte: FonteLida | null = null;
  if (supabaseConfigurado()) fonte = await lerDoBanco(id);
  fonte ??= await lerLocal(id);
  if (!fonte) return null;

  const itens = ordenarItens(fonte.itens);
  const situacao = situacaoNaData(fonte.documento, data);

  const numero = (opcoes.item ?? "").trim();
  let alvo: AlvoFonte | null = null;
  if (numero !== "") {
    const encontrado = itens.find((i) => i.numero === numero);
    const trechoCru = (opcoes.trecho ?? "").trim();
    const trechoPedido = trechoCru !== "";
    alvo = {
      numero,
      existe: encontrado !== undefined,
      trecho_pedido: trechoPedido,
      faixas: encontrado && trechoPedido ? localizarTrecho(encontrado.texto, trechoCru.slice(0, 300)) : null,
    };
  }

  return {
    documento: fonte.documento,
    cabecalho: fonte.cabecalho,
    itens,
    versoes: fonte.versoes,
    data_referencia: data,
    situacao,
    alvo,
  };
}

/** Dados de /fonte/[doc]; null se o documento não existe. */
export const obterPaginaFonte = cache(obterPaginaFonteSemCache);

async function ultimaDoBanco(): Promise<AvaliacaoPublica | null> {
  const { data, error } = await obterSupabase()
    .from("avaliacoes")
    .select("*")
    .order("criado_em", { ascending: false })
    .limit(1);
  if (error) {
    console.error("paginas/avaliacao: " + error.message);
    return null;
  }
  const linha = data?.[0] as ResultadoAvaliacao | undefined;
  if (linha && linha.resumo && typeof linha.resumo === "object" && linha.resultados && typeof linha.resultados === "object") {
    return paraAvaliacaoPublica(linha, "banco");
  }
  return null;
}

async function ultimaDoArquivo(): Promise<AvaliacaoPublica | null> {
  const dir = path.join(process.cwd(), "eval", "resultados");
  const nomes = (await readdir(dir))
    .filter((n) => n.endsWith(".json") && !n.includes("_parcial"))
    .sort()
    .reverse();
  for (const nome of nomes) {
    try {
      const json = JSON.parse(await readFile(path.join(dir, nome), "utf8")) as ResultadoAvaliacao;
      if (typeof json?.resumo?.total_perguntas === "number" && Array.isArray(json.resultados)) {
        return paraAvaliacaoPublica(json, "arquivo");
      }
    } catch {
      // arquivo ilegível: tenta o anterior
    }
  }
  return null;
}

async function obterUltimaAvaliacaoPublicaSemCache(): Promise<AvaliacaoPublica | null> {
  try {
    if (supabaseConfigurado()) {
      try {
        const doBanco = await ultimaDoBanco();
        if (doBanco) return doBanco;
      } catch (e) {
        console.error("paginas/avaliacao: " + (e instanceof Error ? e.message : "falha no banco"));
      }
    }
    return await ultimaDoArquivo();
  } catch (e) {
    console.error("paginas/avaliacao: " + (e instanceof Error ? e.message : "falha ao ler resultados"));
    return null;
  }
}

/** Última avaliação salva, limpa para o público; null se não houver. Nunca lança. */
export const obterUltimaAvaliacaoPublica = cache(obterUltimaAvaliacaoPublicaSemCache);
