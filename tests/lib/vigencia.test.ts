import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ManifestoCorpus } from "@/lib/contratos";
import { estaVigente, versaoVigente } from "@/lib/corpus/vigencia";

const manifesto: ManifestoCorpus = JSON.parse(
  readFileSync(path.join(process.cwd(), "corpus", "manifesto.json"), "utf8").replace(/^\uFEFF/, ""),
);

describe("estaVigente", () => {
  const doc = { vigencia_inicio: "2026-10-01", vigencia_fim: "2026-12-31" };
  it("início e fim contam; um dia antes e depois não", () => {
    expect(estaVigente(doc, "2026-10-01")).toBe(true);
    expect(estaVigente(doc, "2026-12-31")).toBe(true);
    expect(estaVigente(doc, "2026-09-30")).toBe(false);
    expect(estaVigente(doc, "2027-01-01")).toBe(false);
  });
  it("fim null vale para sempre depois do início", () => {
    const aberto = { vigencia_inicio: "2026-10-01", vigencia_fim: null };
    expect(estaVigente(aberto, "2026-09-30")).toBe(false);
    expect(estaVigente(aberto, "2026-10-01")).toBe(true);
    expect(estaVigente(aberto, "2099-12-31")).toBe(true);
  });
  it("data inválida lança erro", () => {
    expect(() => estaVigente(doc, "01/10/2026")).toThrow();
    expect(() => estaVigente(doc, "")).toThrow();
  });
});

describe("versaoVigente (manifesto real)", () => {
  const casos: Array<[string, string, string | null]> = [
    ["regulamento", "2026-09-30", "regulamento-v1"],
    ["regulamento", "2026-10-01", "regulamento-v2"],
    ["regulamento", "2026-12-31", "regulamento-v2"],
    ["regulamento", "2027-01-01", "regulamento-v3"],
    ["aportes", "2026-10-31", "aportes-v1"],
    ["aportes", "2026-11-01", "aportes-v2"],
    ["elegibilidade", "2026-10-28", null],
    ["elegibilidade", "2026-11-29", "elegibilidade-v1"],
  ];
  it.each(casos)("%s em %s -> %s", (familia, data, esperado) => {
    expect(versaoVigente(manifesto.documentos, familia, data)?.id ?? null).toBe(esperado);
  });
  it("data inválida lança erro", () => {
    expect(() => versaoVigente(manifesto.documentos, "regulamento", "ontem")).toThrow();
  });
});
