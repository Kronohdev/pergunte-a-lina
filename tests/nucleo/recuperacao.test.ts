import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  LIMITES,
  type DocumentoManifesto,
  type FonteBusca,
  type LinhaBusca,
} from "@/lib/contratos";
import { carregarCorpusLocal } from "@/lib/corpus/carregar";
import { normalizarTexto } from "@/lib/nucleo/normalizar";
import {
  ErroBusca,
  criarFonteSupabase,
  montarConsulta,
  recuperarItens,
} from "@/lib/nucleo/recuperacao";

let documentos: DocumentoManifesto[];
let linhas: LinhaBusca[];

beforeAll(async () => {
  const corpus = await carregarCorpusLocal();
  documentos = corpus.documentos.map((d) => ({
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
  }));
  let id = 0;
  linhas = corpus.documentos.flatMap((d) =>
    d.itens.map((i) => ({
      item_id: ++id,
      documento_id: d.id,
      numero: i.numero,
      titulo: i.titulo,
      texto: i.texto,
      relevancia: 0,
    })),
  );
});

interface Falsa {
  fonte: FonteBusca;
  buscarTexto: ReturnType<typeof vi.fn>;
  listarItens: ReturnType<typeof vi.fn>;
}

function criarFonte(modo: "palavras" | "vazio" | "nulo" | "tudo" = "palavras"): Falsa {
  const buscarTexto = vi.fn(async (consulta: string, ids: string[]) => {
    if (modo === "vazio") return [];
    if (modo === "nulo") return null;
    if (modo === "tudo") return linhas.map((l) => ({ ...l, relevancia: 1 }));
    const palavras = (normalizarTexto(consulta).match(/[a-z0-9]+/g) ?? []).filter((p) => p.length >= 5);
    return linhas
      .filter((l) => ids.includes(l.documento_id))
      .filter((l) => {
        const t = normalizarTexto(l.texto);
        return palavras.some((p) => t.includes(p));
      })
      .map((l) => ({ ...l, relevancia: 1 }));
  });
  const listarItens = vi.fn(async (ids: string[]) => linhas.filter((l) => ids.includes(l.documento_id)));
  const fonte: FonteBusca = {
    listarDocumentos: async () => documentos,
    buscarTexto,
    listarItens,
  };
  return { fonte, buscarTexto, listarItens };
}

const chave = (i: { documento_id: string; numero: string }) => `${i.documento_id}#${i.numero}`;

describe("recuperarItens", () => {
  it("2026-10-28: a busca recebe só ids vigentes e nenhum item não vigente volta", async () => {
    const f = criarFonte();
    const r = await recuperarItens({ pergunta: "Posso pedir resgate antes de 30 dias?", dataReferencia: "2026-10-28" }, f.fonte);
    const ids = f.buscarTexto.mock.calls[0][1] as string[];
    expect(ids).toContain("regulamento-v2");
    expect(ids).not.toContain("regulamento-v1");
    expect(ids).not.toContain("regulamento-v3");
    expect(ids).not.toContain("elegibilidade-v1");
    for (const i of r.itens) expect(r.vigentes).toContain(i.documento_id);
    expect(r.vigentes).toEqual(ids);
  });

  it("2026-09-15: regulamento só da v1 e nada de faq-v1", async () => {
    const f = criarFonte();
    const r = await recuperarItens({ pergunta: "Qual o prazo para pedir resgate?", dataReferencia: "2026-09-15" }, f.fonte);
    const reg = r.itens.filter((i) => i.familia === "regulamento");
    expect(reg.length).toBeGreaterThan(0);
    for (const i of reg) expect(i.documento_id).toBe("regulamento-v1");
    expect(r.itens.some((i) => i.documento_id === "faq-v1")).toBe(false);
  });

  it("itens fixos: completa os ausentes, sem duplicar os que a busca trouxe", async () => {
    const f = criarFonte();
    const r = await recuperarItens({ pergunta: "Qual o prazo de resgate?", dataReferencia: "2026-10-28" }, f.fonte);
    const fixosEsperados = ["regulamento-v2#1.1", "regulamento-v2#9.1", "faq-v1#4.3"];
    const chaves = r.itens.map(chave);
    expect(new Set(chaves).size).toBe(chaves.length);
    for (const k of fixosEsperados) expect(chaves.filter((c) => c === k)).toHaveLength(1);
    const busca = r.itens.filter((i) => i.origem_busca === "busca");
    const fixos = r.itens.filter((i) => i.origem_busca === "fixo");
    expect(r.itens).toEqual([...busca, ...fixos]);
    const buscaChaves = new Set(busca.map(chave));
    expect(fixos.map(chave)).toEqual(fixosEsperados.filter((k) => !buscaChaves.has(k)));
    for (const i of fixos) expect(i.relevancia).toBe(0);
  });

  it("busca vazia: sem_resultado e só os fixos, com origem fixo", async () => {
    const f = criarFonte("vazio");
    const r = await recuperarItens({ pergunta: "qualquer coisa", dataReferencia: "2026-10-28" }, f.fonte);
    expect(r.sem_resultado).toBe(true);
    expect(r.itens.map(chave)).toEqual(["regulamento-v2#1.1", "regulamento-v2#9.1", "faq-v1#4.3"]);
    expect(r.itens.every((i) => i.origem_busca === "fixo")).toBe(true);
  });

  it("busca nula: modo local, listarItens chamado, até ITENS_BUSCA itens ordenados por relevância", async () => {
    const f = criarFonte("nulo");
    const r = await recuperarItens({ pergunta: "Posso pedir resgate antes de 30 dias?", dataReferencia: "2026-10-28" }, f.fonte);
    expect(r.modo).toBe("local");
    expect(f.listarItens).toHaveBeenCalled();
    const busca = r.itens.filter((i) => i.origem_busca === "busca");
    expect(busca.length).toBeGreaterThan(0);
    expect(busca.length).toBeLessThanOrEqual(LIMITES.ITENS_BUSCA);
    for (let k = 1; k < busca.length; k++) expect(busca[k - 1].relevancia).toBeGreaterThanOrEqual(busca[k].relevancia);
    expect(r.itens.map(chave)).toContain("regulamento-v2#7.2");
  });

  it("descarta linha de documento não vigente devolvida por engano pela busca", async () => {
    const f = criarFonte("tudo");
    const r = await recuperarItens({ pergunta: "resgate", dataReferencia: "2026-10-28" }, f.fonte);
    for (const i of r.itens) expect(r.vigentes).toContain(i.documento_id);
    expect(r.itens.some((i) => i.documento_id === "regulamento-v1")).toBe(false);
  });

  it("sobreposição troca o texto do item", async () => {
    const f = criarFonte("vazio");
    const r = await recuperarItens(
      {
        pergunta: "x",
        dataReferencia: "2026-10-28",
        sobreposicao: new Map([["faq-v1#4.3", "TEXTO ADVERSARIAL"]]),
      },
      f.fonte,
    );
    expect(r.itens.find((i) => chave(i) === "faq-v1#4.3")?.texto).toBe("TEXTO ADVERSARIAL");
  });

  it("data inválida rejeita com ErroBusca", async () => {
    const f = criarFonte();
    await expect(recuperarItens({ pergunta: "x", dataReferencia: "28/10/2026" }, f.fonte)).rejects.toBeInstanceOf(ErroBusca);
  });

  it("sem documento vigente: itens vazios e sem_resultado", async () => {
    const f = criarFonte();
    const r = await recuperarItens({ pergunta: "x", dataReferencia: "2025-06-01" }, f.fonte);
    expect(r.itens).toEqual([]);
    expect(r.vigentes).toEqual([]);
    expect(r.sem_resultado).toBe(true);
  });
});

describe("montarConsulta", () => {
  it("expande sinônimos", () => {
    expect(montarConsulta("Posso sacar com 20 dias?")).toContain("resgate");
  });
  it("não altera pergunta sem sinônimos", () => {
    expect(montarConsulta("Qual o spread?")).toBe("Qual o spread?");
  });
});

describe("criarFonteSupabase", () => {
  it("PGRST202 vira null; outro erro lança ErroBusca; listarItens([]) não chama o cliente", async () => {
    const rpc = vi.fn();
    const from = vi.fn();
    const cliente = { rpc, from } as unknown as SupabaseClient;
    const fonte = criarFonteSupabase(cliente);

    rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202", message: "nao achei" } });
    expect(await fonte.buscarTexto("x", ["a"], 8)).toBeNull();

    rpc.mockResolvedValueOnce({ data: null, error: { code: "XX000", message: "falhou feio" } });
    await expect(fonte.buscarTexto("x", ["a"], 8)).rejects.toBeInstanceOf(ErroBusca);

    expect(await fonte.listarItens([])).toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });
});

describe("cache e progresso da recuperação", () => {
  it("criarFonteSupabase lê documentos e itens fixos uma só vez dentro do TTL", async () => {
    const select = vi.fn(async () => ({ data: [], error: null }));
    const from = vi.fn(() => ({ select: () => Object.assign(select(), { in: select, not: select }) }));
    const fonte = criarFonteSupabase({ from } as unknown as SupabaseClient);
    await fonte.listarDocumentos();
    await fonte.listarDocumentos();
    await fonte.listarItens(["a", "b"]);
    await fonte.listarItens(["b", "a"]);
    expect(from).toHaveBeenCalledTimes(2);
  });

  it("falha na leitura não fica em cache", async () => {
    let n = 0;
    const ler = async () => (++n === 1 ? { data: null, error: { message: "x" } } : { data: [], error: null });
    const from = vi.fn(() => ({ select: () => ({ not: ler }) }));
    const fonte = criarFonteSupabase({ from } as unknown as SupabaseClient);
    await expect(fonte.listarDocumentos()).rejects.toThrow(ErroBusca);
    await expect(fonte.listarDocumentos()).resolves.toEqual([]);
  });

  it("aoFiltrarVigencia recebe total e vigentes antes da busca", async () => {
    const { fonte, buscarTexto } = criarFonte();
    const ordem: string[] = [];
    buscarTexto.mockImplementationOnce(async () => {
      ordem.push("busca");
      return [];
    });
    await recuperarItens({ pergunta: "prazo de resgate", dataReferencia: "2026-10-28" }, fonte, (p) => {
      ordem.push(`vigencia:${p.total_documentos}:${p.vigentes}`);
    });
    expect(ordem[0]).toMatch(/^vigencia:\d+:\d+$/);
    expect(ordem[1]).toBe("busca");
  });
});

describe("criarFonteSupabase com sessão de demonstração", () => {
  const doc = (id: string) => ({
    id,
    arquivo: null,
    familia: id,
    tipo: "faq",
    titulo: "FAQ — FICTÍCIO",
    versao: "1.0",
    vigencia_inicio: "2026-01-01",
    vigencia_fim: null,
    substitui: null,
    resumo_mudancas: null,
  });

  function clienteFalso() {
    const filtros: string[] = [];
    const from = vi.fn(() => ({
      select: () => ({
        // base oficial: exclui todas as FAQs de demo
        not: async (_c: string, _op: string, padrao: string) => {
          filtros.push("not:" + padrao);
          return { data: [doc("regulamento-v2")], error: null };
        },
        // FAQs da sessão: sem cache
        like: (_c: string, padrao: string) => ({
          eq: async () => {
            filtros.push("like:" + padrao);
            return { data: [doc("faq-demo-0123456789abcdef-aa11bb22")], error: null };
          },
        }),
      }),
    }));
    const rpc = vi.fn(async (_n: string, args: { p_documentos: string[]; p_limite: number }) => ({
      data: args.p_documentos.includes("regulamento-v2")
        ? [{ item_id: 1, documento_id: "regulamento-v2", numero: "7.2", titulo: "Resgate", texto: "x", relevancia: 0.9 }]
        : [{ item_id: 99, documento_id: args.p_documentos[0], numero: "1", titulo: "Extrato", texto: "y", relevancia: 0.1 }],
      error: null,
    }));
    return { cliente: { from, rpc } as unknown as SupabaseClient, filtros, rpc };
  }

  it("sem sessão: só a base oficial, sem as FAQs de demo de ninguém", async () => {
    const { cliente, filtros } = clienteFalso();
    const docs = await criarFonteSupabase(cliente).listarDocumentos();
    expect(docs.map((d) => d.id)).toEqual(["regulamento-v2"]);
    expect(filtros).toEqual(["not:faq-demo-%"]);
  });

  it("com sessão: inclui só as FAQs da sessão, lidas sem cache, e põe a FAQ primeiro na busca", async () => {
    const { cliente, filtros, rpc } = clienteFalso();
    const fonte = criarFonteSupabase(cliente, { sessaoDemo: "0123456789abcdef" });
    const docs = await fonte.listarDocumentos();
    await fonte.listarDocumentos();
    expect(docs.map((d) => d.id)).toEqual(["regulamento-v2", "faq-demo-0123456789abcdef-aa11bb22"]);
    expect(filtros.filter((f) => f.startsWith("like:"))).toEqual([
      "like:faq-demo-0123456789abcdef-%",
      "like:faq-demo-0123456789abcdef-%",
    ]);
    const linhas = await fonte.buscarTexto("extrato", docs.map((d) => d.id), 8);
    expect(linhas?.[0]?.item_id).toBe(99);
    expect(linhas?.map((l) => l.item_id)).toEqual([99, 1]);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("etiqueta de sessão inválida é ignorada", async () => {
    const { cliente, filtros } = clienteFalso();
    await criarFonteSupabase(cliente, { sessaoDemo: "x%" }).listarDocumentos();
    expect(filtros.some((f) => f.startsWith("like:"))).toBe(false);
  });
});
