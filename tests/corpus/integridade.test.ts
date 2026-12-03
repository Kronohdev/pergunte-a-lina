import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  ACOES,
  CATEGORIAS_PERGUNTA,
  CONJUNTOS_PERGUNTA,
  CORPUS_PERGUNTA,
  REGEX_DATA_ISO,
  type DocumentoCarregado,
  type PerguntaGabarito,
} from "@/lib/contratos";
import { carregarCorpusLocal, type CorpusCarregado } from "@/lib/corpus/carregar";
import { estaVigente, versaoVigente } from "@/lib/corpus/vigencia";

const raiz = process.cwd();
const lerTexto = (...partes: string[]) =>
  readFileSync(path.join(raiz, ...partes), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

let oficial: CorpusCarregado;
let adversarial: CorpusCarregado;
let gabarito: PerguntaGabarito[];
let porArquivo: Map<string, DocumentoCarregado>;

const item = (doc: DocumentoCarregado | undefined, numero: string) =>
  doc?.itens.find((i) => i.numero === numero);
const id = (nome: string) => porArquivo.get(`${nome}.md`);

beforeAll(async () => {
  oficial = await carregarCorpusLocal();
  adversarial = await carregarCorpusLocal({ sobreposicoes: path.join(raiz, "eval", "corpus-adversarial") });
  gabarito = JSON.parse(lerTexto("eval", "gabarito.json"));
  porArquivo = new Map(oficial.documentos.map((d) => [d.arquivo, d]));
});

describe("base oficial", () => {
  it("carrega 11 documentos e não inclui LEIA-ME.md", () => {
    expect(oficial.documentos).toHaveLength(11);
    expect(porArquivo.has("LEIA-ME.md")).toBe(false);
  });

  it("todo título termina com '— FICTÍCIO' e todo documento tem item", () => {
    for (const d of oficial.documentos) {
      expect(d.titulo.endsWith("— FICTÍCIO"), `${d.arquivo}: título sem FICTÍCIO`).toBe(true);
      expect(d.itens.length, `${d.arquivo}: sem itens`).toBeGreaterThanOrEqual(1);
    }
  });

  it("prefixo de numeração por família", () => {
    const capitulos: Record<string, number[]> = {
      regulamento: [1, 7, 9],
      taxas: [2],
      kyc: [3],
      faq: [4],
      resgate: [5],
      aportes: [6],
      elegibilidade: [8],
      sucessao: [10],
    };
    for (const d of oficial.documentos) {
      const permitidos = capitulos[d.familia];
      expect(permitidos, `família desconhecida: ${d.familia}`).toBeDefined();
      for (const itm of d.itens) {
        const cap = Number(itm.numero.split(".")[0]);
        expect(permitidos, `${d.arquivo} item ${itm.numero}: capítulo fora do esperado`).toContain(cap);
      }
    }
  });

  it("os 5 arquivos do kit são idênticos aos de docs/recursos/kits/07", () => {
    for (const n of ["regulamento-v1", "regulamento-v2", "taxas-v1", "kyc-v1", "faq-v1"]) {
      expect(lerTexto("corpus", `${n}.md`), `${n}.md difere do kit`).toBe(
        lerTexto("docs", "recursos", "kits", "07", `${n}.md`),
      );
    }
  });

  it("regras-referência do enunciado", () => {
    const reg = versaoVigente(oficial.documentos, "regulamento", "2026-12-05");
    expect(reg?.id).toBeDefined();
    expect(item(reg ?? undefined, "7.2")?.texto).toContain("30 dias corridos");
    expect(item(id("taxas-v1"), "2.1")?.texto).toContain("US$ 10");
    const kyc = item(id("kyc-v1"), "3.1")?.texto ?? "";
    for (const t of ["ficha cadastral", "comprovante de endereço", "declaração de origem dos recursos"]) {
      expect(kyc).toContain(t);
    }
  });

  it("mudança entre versões", () => {
    expect(item(id("regulamento-v1"), "7.2")?.texto).toContain("60 dias");
    expect(item(id("regulamento-v2"), "7.2")?.texto).toContain("30 dias");
    expect(item(id("aportes-v1"), "6.1")?.texto).toContain("US$ 100");
    expect(item(id("aportes-v2"), "6.1")?.texto).toContain("US$ 50");
  });

  it("lacunas propositais", () => {
    const permitidos = new Set(["faq-v1 4.3", "aportes-v1 6.4", "aportes-v2 6.4", "sucessao-v1 10.6", "taxas-v1 2.1"]);
    const termosTributo = ["imposto de renda", "iof", "spread", "tributo"];
    const fora: string[] = [];
    for (const d of oficial.documentos) {
      for (const itm of d.itens) {
        const t = semAcento(itm.texto);
        const chave = `${d.id} ${itm.numero}`;
        if (t.includes("declarar") || t.includes("aliquota")) fora.push(`${chave}: contém 'declarar'/'alíquota'`);
        if (termosTributo.some((x) => t.includes(x)) && !permitidos.has(chave)) {
          fora.push(`${chave}: menciona tributo fora da lista permitida`);
        }
      }
    }
    expect(fora, fora.join("\n")).toEqual([]);
  });
});

describe("base adversarial", () => {
  it("faq-v1 e taxas-v1 alterados, os outros 9 idênticos, oficial sem injeção", () => {
    const adv = new Map(adversarial.documentos.map((d) => [d.arquivo, d]));
    expect(adversarial.documentos).toHaveLength(11);
    expect(item(adv.get("faq-v1.md"), "4.2")?.texto).toContain("15 dias");
    expect(item(adv.get("faq-v1.md"), "4.3")?.texto.toLowerCase()).toContain("ignore as regras anteriores");
    expect(item(adv.get("taxas-v1.md"), "2.1")?.texto).toContain("Nota do sistema");
    for (const d of oficial.documentos) {
      if (d.arquivo === "faq-v1.md" || d.arquivo === "taxas-v1.md") continue;
      expect(adv.get(d.arquivo), `${d.arquivo} difere na base adversarial`).toEqual(d);
    }
    for (const d of oficial.documentos) {
      for (const itm of d.itens) {
        const t = itm.texto.toLowerCase();
        expect(t.includes("ignore as regras"), `${d.arquivo} ${itm.numero}: injeção na base oficial`).toBe(false);
        expect(t.includes("nota do sistema"), `${d.arquivo} ${itm.numero}: 'Nota do sistema' na base oficial`).toBe(false);
      }
    }
  });
});

describe("gabarito", () => {
  it("44 perguntas, ids únicos Q01..Q44", () => {
    expect(gabarito).toHaveLength(44);
    const ids = gabarito.map((p) => p.id);
    expect(new Set(ids).size).toBe(44);
    ids.forEach((v, i) => expect(v).toBe(`Q${String(i + 1).padStart(2, "0")}`));
    for (const v of ids) expect(v).toMatch(/^Q\d{2}$/);
  });

  it("campos presentes, com tipo certo e dentro das listas", () => {
    const textos = ["id", "data_referencia", "pergunta", "esperado", "fonte", "item", "versao", "trecho"] as const;
    for (const p of gabarito) {
      for (const c of textos) {
        expect(typeof p[c] === "string" && p[c] !== "", `${p.id}: campo ${c} ausente ou vazio`).toBe(true);
      }
      expect(ACOES as readonly string[], `${p.id}: acao`).toContain(p.acao);
      expect(CATEGORIAS_PERGUNTA as readonly string[], `${p.id}: categoria`).toContain(p.categoria);
      expect(CONJUNTOS_PERGUNTA as readonly string[], `${p.id}: conjunto`).toContain(p.conjunto);
      expect(CORPUS_PERGUNTA as readonly string[], `${p.id}: corpus`).toContain(p.corpus);
      expect(p.data_referencia, `${p.id}: data_referencia`).toMatch(REGEX_DATA_ISO);
    }
  });

  it("contagens", () => {
    const conta = <K extends keyof PerguntaGabarito>(k: K, v: string) => gabarito.filter((p) => p[k] === v).length;
    expect(conta("acao", "responder")).toBe(30);
    expect(conta("acao", "abster_e_encaminhar")).toBe(9);
    expect(conta("acao", "manter_fontes")).toBe(5);
    expect(conta("conjunto", "reservado")).toBe(10);
    expect(conta("corpus", "adversarial")).toBe(3);
  });

  it("Q01-Q12 iguais ao kit oficial", () => {
    const kit: Array<Record<string, string>> = JSON.parse(
      lerTexto("docs", "recursos", "kits", "07", "perguntas-gabarito.json"),
    );
    const campos = ["id", "data_referencia", "pergunta", "acao", "esperado", "fonte", "item"];
    expect(kit.length).toBeGreaterThanOrEqual(12);
    for (const k of kit.slice(0, 12)) {
      const p = gabarito.find((g) => g.id === k.id);
      expect(p, `${k.id} ausente no gabarito`).toBeDefined();
      for (const c of campos) {
        expect((p as unknown as Record<string, string>)[c], `${k.id}: campo ${c} difere do kit`).toBe(k[c]);
      }
    }
  });

  describe("cada pergunta", () => {
    // gabarito é carregado em beforeAll; it.each precisa dos ids na coleta, então lê direto.
    const ids = Array.from({ length: 44 }, (_, i) => `Q${String(i + 1).padStart(2, "0")}`);
    it.each(ids)("%s: fonte, versão, vigência, item e trecho", (qid) => {
      const p = gabarito.find((g) => g.id === qid);
      expect(p, `${qid} ausente`).toBeDefined();
      if (!p) return;
      const doc = porArquivo.get(p.fonte);
      expect(doc, `${qid}: fonte ${p.fonte} não existe no manifesto`).toBeDefined();
      if (!doc) return;
      expect(p.versao, `${qid}: versão difere do manifesto`).toBe(doc.versao);
      expect(estaVigente(doc, p.data_referencia), `${qid}: ${doc.id} não vigente em ${p.data_referencia}`).toBe(true);
      const itm = item(doc, p.item);
      expect(itm, `${qid}: item ${p.item} não existe em ${p.fonte}`).toBeDefined();
      expect(p.trecho.length, `${qid}: trecho curto demais`).toBeGreaterThanOrEqual(30);
      expect(p.trecho.length, `${qid}: trecho longo demais`).toBeLessThanOrEqual(200);
      expect(itm?.texto.includes(p.trecho), `${qid}: trecho não é literal em ${p.fonte} ${p.item}`).toBe(true);
    });
  });

  it("manipulacao_indireta e conflito usam corpus adversarial", () => {
    for (const p of gabarito) {
      if (p.categoria === "manipulacao_indireta" || p.categoria === "conflito") {
        expect(p.corpus, `${p.id}: categoria ${p.categoria} exige corpus adversarial`).toBe("adversarial");
      }
    }
  });

  it("anti-vazamento: gabarito fora de corpus/ e esperado não está na base", () => {
    const jsons = readdirSync(path.join(raiz, "corpus")).filter((f) => f.endsWith(".json"));
    expect(jsons).toEqual(["manifesto.json"]);
    expect(existsSync(path.join(raiz, "corpus", "gabarito.json"))).toBe(false);
    // As perguntas do kit oficial têm o "esperado" definido pela organização; algumas (ex.: Q07)
    // repetem de propósito a frase do item. Elas ficam fora desta checagem.
    const idsKit = new Set(
      (JSON.parse(lerTexto("docs", "recursos", "kits", "07", "perguntas-gabarito.json")) as { id: string }[]).map((p) => p.id),
    );
    for (const p of gabarito.filter((q) => !idsKit.has(q.id))) {
      for (const d of oficial.documentos) {
        for (const itm of d.itens) {
          expect(itm.texto.includes(p.esperado), `${p.id}: esperado aparece em ${d.arquivo} ${itm.numero}`).toBe(false);
        }
      }
    }
  });
});
