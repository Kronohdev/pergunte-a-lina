import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ITENS_FIXOS_CONTEXTO,
  LIMITES,
  REGEX_DATA_ISO,
  type DocumentoManifesto,
  type EntradaRecuperacao,
  type FonteBusca,
  type ItemRecuperado,
  type LinhaBusca,
  type ModoBusca,
  type ResultadoRecuperacao,
} from "../contratos";
import { estaVigente } from "../corpus/vigencia";

export class ErroBusca extends Error {}

function normalizar(t: string): string {
  return t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

const REGEX_TOKEN = /[\p{L}\p{N}]+/gu;

function tokens(t: string): string[] {
  return normalizar(t).match(REGEX_TOKEN) ?? [];
}

// ---------------------------------------------------------------------------
// Fonte real (Supabase)
// ---------------------------------------------------------------------------

/** Cache em memória por instância do servidor (TTL curto): documentos e itens fixos não mudam a cada pergunta. */
const TTL_CACHE_MS = 60_000;

const caches = new WeakMap<object, Map<string, { expira: number; valor: Promise<unknown> }>>();

function lembrar<T>(cliente: object, chave: string, carregar: () => Promise<T>): Promise<T> {
  let mapa = caches.get(cliente);
  if (!mapa) caches.set(cliente, (mapa = new Map()));
  const atual = mapa.get(chave);
  if (atual && atual.expira > Date.now()) return atual.valor as Promise<T>;
  const valor = carregar();
  mapa.set(chave, { expira: Date.now() + TTL_CACHE_MS, valor });
  valor.catch(() => mapa.delete(chave)); // falha não fica em cache
  return valor;
}

export function criarFonteSupabase(supabase: SupabaseClient): FonteBusca {
  return {
    listarDocumentos: () =>
      lembrar(supabase, "documentos", async () => {
        const { data, error } = await supabase
          .from("documentos")
          .select("id, arquivo, familia, tipo, titulo, versao, vigencia_inicio, vigencia_fim, substitui, resumo_mudancas");
        if (error) throw new ErroBusca("documentos: " + error.message);
        return (data ?? []).map((linha): DocumentoManifesto => ({
          id: linha.id,
          arquivo: linha.arquivo ?? `${linha.id}.md`,
          familia: linha.familia,
          tipo: linha.tipo,
          titulo: linha.titulo,
          versao: linha.versao,
          vigencia_inicio: linha.vigencia_inicio,
          vigencia_fim: linha.vigencia_fim ?? null,
          substitui: linha.substitui ?? null,
          resumo_mudancas: linha.resumo_mudancas ?? null,
        }));
      }),

    async buscarTexto(consulta, ids, limite) {
      const { data, error } = await supabase.rpc("buscar_itens", {
        p_consulta: consulta,
        p_documentos: ids,
        p_limite: limite,
      });
      if (error) {
        if (error.code === "PGRST202" || error.message.includes("Could not find the function")) {
          return null;
        }
        throw new ErroBusca("buscar_itens: " + error.message);
      }
      return ((data ?? []) as LinhaBusca[]).map((l) => ({
        item_id: Number(l.item_id),
        documento_id: l.documento_id,
        numero: l.numero,
        titulo: l.titulo,
        texto: l.texto,
        relevancia: Number(l.relevancia),
      }));
    },

    listarItens: (ids) => {
      if (ids.length === 0) return Promise.resolve([]);
      return lembrar(supabase, "itens:" + [...ids].sort().join(","), async () => {
        const { data, error } = await supabase
          .from("itens")
          .select("id, documento_id, numero, titulo, texto")
          .in("documento_id", ids);
        if (error) throw new ErroBusca("itens: " + error.message);
        return (data ?? []).map((l): LinhaBusca => ({
          item_id: Number(l.id),
          documento_id: l.documento_id,
          numero: l.numero,
          titulo: l.titulo,
          texto: l.texto,
          relevancia: 0,
        }));
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Expansão de sinônimos
// ---------------------------------------------------------------------------

const SINONIMOS: ReadonlyArray<readonly [string[], string]> = [
  [["sacar", "saque", "saques", "retirar", "retirada", "resgatar", "resgato"], "resgate"],
  [["receber", "recebo", "recebe", "liquidacao", "liquidar", "pagamento"], "liquidação resgate"],
  [["tarifa", "tarifas", "custo", "custos", "cobranca", "cobrado", "cobra"], "taxa"],
  [["menor", "menores", "filho", "filha", "filhos", "idade", "anos", "adolescente"], "idade cotista menores"],
  [["empresa", "empresas", "cnpj", "firma"], "pessoa jurídica"],
  [
    ["heranca", "herdeiro", "herdeiros", "herdei", "faleceu", "falecimento", "morreu", "morte", "obito"],
    "sucessão herdeiros óbito partilha",
  ],
  [["beneficiario", "beneficiaria", "beneficiarios"], "beneficiários"],
  [["dolar", "dolares", "cambio", "cotacao"], "câmbio cotação conversão"],
  [["deposito", "depositar", "transferir", "transferencia", "aportar"], "aporte"],
  [["documento", "documentos", "cadastro", "papelada", "ficha"], "ficha cadastral comprovante declaração"],
  [["imposto", "irpf", "tributo", "tributos", "iof", "declarar", "declaro", "isento"], "imposto tributos"],
  [["cancelar", "cancelo", "cancelamento", "desistir"], "cancelamento análise aprovado"],
  [["esposa", "marido", "conjuge", "terceiro", "terceiros"], "titularidade terceiros conta"],
  [["email", "telefone", "whatsapp", "mensagem"], "canal pedido área cotista"],
  [["exterior", "portugal", "estrangeiro", "moro", "mora", "residente"], "residentes exterior"],
  [
    ["garante", "garantia", "perder", "perda", "perdas", "cair", "rentabilidade", "lucro"],
    "rentabilidade perdas saldo",
  ],
  [["minimo", "minima"], "mínimo"],
];

const MAPA_SINONIMOS = new Map<string, string>(
  SINONIMOS.flatMap(([chaves, expansao]) => chaves.map((c) => [c, expansao] as const)),
);

export function montarConsulta(pergunta: string): string {
  const expansoes: string[] = [];
  for (const token of tokens(pergunta)) {
    const expansao = MAPA_SINONIMOS.get(token);
    if (expansao !== undefined && !expansoes.includes(expansao)) expansoes.push(expansao);
  }
  return expansoes.length === 0 ? pergunta : pergunta + " " + expansoes.join(" ");
}

// ---------------------------------------------------------------------------
// Pontuação local (modo "local")
// ---------------------------------------------------------------------------

const STOPWORDS = new Set(
  (
    "de da do das dos que para por com sem uma uns umas meu minha meus minhas seu sua posso pode isso esta este " +
    "essa esse qual quais quanto quantos como quando onde nao sim mais menos antes depois ja ate ser ter tem vou " +
    "sou foi sao"
  ).split(" "),
);

export function pontuarLocal(item: { titulo: string; texto: string }, consulta: string): number {
  const termos = [...new Set(tokens(consulta).filter((t) => t.length >= 3 && !STOPWORDS.has(t)))];
  const titulo = normalizar(item.titulo);
  const texto = normalizar(item.texto);
  let pontos = 0;
  for (const termo of termos) {
    const raiz = termo.length > 5 ? termo.slice(0, -2) : termo;
    if (titulo.includes(raiz)) pontos += 2;
    if (texto.includes(raiz)) pontos += 1;
  }
  return pontos;
}

// ---------------------------------------------------------------------------
// Recuperação
// ---------------------------------------------------------------------------

function comparar(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export interface ProgressoRecuperacao {
  total_documentos: number;
  vigentes: number;
}

/** `aoFiltrarVigencia` é chamado quando a filtragem por data termina (antes da busca textual). */
export async function recuperarItens(
  entrada: EntradaRecuperacao,
  fonte: FonteBusca,
  aoFiltrarVigencia?: (p: ProgressoRecuperacao) => void,
): Promise<ResultadoRecuperacao> {
  const { dataReferencia } = entrada;
  if (!REGEX_DATA_ISO.test(dataReferencia)) throw new ErroBusca("data inválida");

  const documentos = await fonte.listarDocumentos();
  const vigentesDocs = documentos.filter((d) => estaVigente(d, dataReferencia));
  const idsVigentes = vigentesDocs.map((d) => d.id);
  const consulta = montarConsulta(entrada.pergunta);
  aoFiltrarVigencia?.({ total_documentos: documentos.length, vigentes: idsVigentes.length });

  if (idsVigentes.length === 0) {
    return { itens: [], documentos, vigentes: [], modo: "rpc", sem_resultado: true, consulta };
  }

  const permitidos = new Set(idsVigentes);
  let modo: ModoBusca = "rpc";
  let todos: LinhaBusca[] | null = null;
  let linhasDaBusca: LinhaBusca[];

  // Itens fixos: documento vigente de cada família fixa. Lidos em paralelo com a busca (uma ida ao banco a menos).
  const familiasFixas = new Set(ITENS_FIXOS_CONTEXTO.map((f) => f.familia));
  const docsFixos = vigentesDocs.filter((d) => familiasFixas.has(d.familia));
  const [retorno, itensFixosLidos] = await Promise.all([
    fonte.buscarTexto(consulta, idsVigentes, LIMITES.ITENS_BUSCA),
    fonte.listarItens(docsFixos.map((d) => d.id)),
  ]);
  if (retorno === null) {
    modo = "local";
    const itensTodos = await fonte.listarItens(idsVigentes);
    todos = itensTodos;
    linhasDaBusca = itensTodos
      .map((l) => ({ ...l, relevancia: pontuarLocal(l, consulta) }))
      .filter((l) => l.relevancia > 0)
      .sort(
        (a, b) =>
          b.relevancia - a.relevancia ||
          comparar(a.documento_id, b.documento_id) ||
          comparar(a.numero, b.numero),
      )
      .slice(0, LIMITES.ITENS_BUSCA);
  } else {
    linhasDaBusca = retorno;
  }
  linhasDaBusca = linhasDaBusca.filter((l) => permitidos.has(l.documento_id));

  // Item com o número indicado em cada documento fixo.
  if (todos === null) todos = itensFixosLidos;

  const jaPresentes = new Set(linhasDaBusca.map((l) => `${l.documento_id}#${l.numero}`));
  const linhasFixas: LinhaBusca[] = [];
  for (const { familia, numero } of ITENS_FIXOS_CONTEXTO) {
    const doc = docsFixos.find((d) => d.familia === familia);
    if (!doc) continue;
    const linha = todos.find((l) => l.documento_id === doc.id && l.numero === numero);
    if (!linha) continue;
    const chave = `${doc.id}#${numero}`;
    if (jaPresentes.has(chave)) continue;
    jaPresentes.add(chave);
    linhasFixas.push({ ...linha, relevancia: 0 });
  }

  const porId = new Map(documentos.map((d) => [d.id, d]));
  const montar = (l: LinhaBusca, origem: "busca" | "fixo"): ItemRecuperado | null => {
    const doc = porId.get(l.documento_id);
    if (!doc) return null;
    const texto = entrada.sobreposicao?.get(`${l.documento_id}#${l.numero}`) ?? l.texto;
    return {
      item_id: l.item_id,
      documento_id: l.documento_id,
      arquivo: doc.arquivo,
      familia: doc.familia,
      titulo_documento: doc.titulo,
      versao: doc.versao,
      vigencia_inicio: doc.vigencia_inicio,
      vigencia_fim: doc.vigencia_fim,
      numero: l.numero,
      titulo: l.titulo,
      texto,
      relevancia: l.relevancia,
      origem_busca: origem,
    };
  };

  const itens = [
    ...linhasDaBusca.map((l) => montar(l, "busca")),
    ...linhasFixas.map((l) => montar(l, "fixo")),
  ].filter((i): i is ItemRecuperado => i !== null);

  return {
    itens,
    documentos,
    vigentes: idsVigentes,
    modo,
    sem_resultado: linhasDaBusca.length === 0,
    consulta,
  };
}
