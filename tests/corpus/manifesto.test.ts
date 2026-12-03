import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ManifestoCorpus } from "@/lib/contratos";
import { validarManifesto } from "@/lib/corpus/manifesto";
import { ErroCorpus } from "@/lib/corpus/parser";

const real: ManifestoCorpus = JSON.parse(
  readFileSync(path.join(process.cwd(), "corpus", "manifesto.json"), "utf8").replace(/^\uFEFF/, ""),
);

function alterar(fn: (m: ManifestoCorpus) => void): ManifestoCorpus {
  const c = structuredClone(real);
  fn(c);
  return c;
}
const doc = (m: ManifestoCorpus, id: string) => m.documentos.find((d) => d.id === id)!;

describe("validarManifesto", () => {
  it("o manifesto real é válido", () => {
    expect(() => validarManifesto(real)).not.toThrow();
  });

  const casos: Array<[string, RegExp, (m: ManifestoCorpus) => void]> = [
    ["tipo inválido", /tipo inválido/, (m) => { (m.documentos[0] as { tipo: string }).tipo = "inexistente"; }],
    ["vigencia_inicio fora do formato ISO", /vigencia_inicio inválida/, (m) => { m.documentos[0].vigencia_inicio = "01/10/2026"; }],
    ["vigencia_fim antes do início", /vigencia_fim anterior ao início/, (m) => { doc(m, "regulamento-v2").vigencia_fim = "2026-09-01"; }],
    ["arquivo diferente de id.md", /arquivo deve ser/, (m) => { m.documentos[0].arquivo = "outro.md"; }],
    ["id duplicado", /id repetido/, (m) => { m.documentos[1].id = m.documentos[0].id; m.documentos[1].arquivo = `${m.documentos[0].id}.md`; }],
    ["substitui com id inexistente", /não existe/, (m) => { doc(m, "regulamento-v2").substitui = "nao-existe-v9"; }],
    ["vigências sobrepostas na mesma família", /sobrep/, (m) => { doc(m, "regulamento-v1").vigencia_fim = "2026-10-15"; }],
  ];
  it.each(casos)("falha: %s", (_nome, padrao, fn) => {
    const m = alterar(fn);
    expect(() => validarManifesto(m)).toThrow(padrao);
    expect(() => validarManifesto(m)).toThrow(ErroCorpus);
  });

  it("com dois problemas, a mensagem lista os dois", () => {
    const m = alterar((c) => {
      (c.documentos[0] as { tipo: string }).tipo = "inexistente";
      doc(c, "aportes-v2").substitui = "nao-existe-v9";
    });
    let msg = "";
    try {
      validarManifesto(m);
    } catch (e) {
      msg = (e as Error).message;
    }
    expect(msg).toContain("tipo inválido");
    expect(msg).toContain("nao-existe-v9");
  });
});
