import { describe, expect, it } from "vitest";
import { ErroCorpus, parsearDocumento } from "@/lib/corpus/parser";

const DOC = `# Documento de Teste — FICTÍCIO

Versão 1.0
Vigência: 2026-01-01

## 1.1 Primeiro
Texto do primeiro.

## 1.2 Segundo
Texto do segundo.
`;

describe("parsearDocumento", () => {
  it("documento válido com 2 itens", () => {
    const r = parsearDocumento(DOC, "teste.md");
    expect(r.titulo).toBe("Documento de Teste — FICTÍCIO");
    expect(r.cabecalho).toBe("Versão 1.0\nVigência: 2026-01-01");
    expect(r.itens).toEqual([
      { numero: "1.1", titulo: "Primeiro", texto: "Texto do primeiro." },
      { numero: "1.2", titulo: "Segundo", texto: "Texto do segundo." },
    ]);
  });

  it("CRLF e BOM dão o mesmo resultado", () => {
    const igual = parsearDocumento(DOC, "teste.md");
    const crlf = parsearDocumento("\uFEFF" + DOC.replace(/\n/g, "\r\n"), "teste.md");
    expect(crlf).toEqual(igual);
  });

  it("preserva várias linhas e parágrafos; 3+ quebras viram 2; sem espaços nas pontas", () => {
    const md = "# T — FICTÍCIO\n\n## 1.1 A\n\n  Linha um\nlinha dois\n\n\n\n\nOutro parágrafo.  \n\n\n";
    const r = parsearDocumento(md, "t.md");
    expect(r.itens[0].texto).toBe("Linha um\nlinha dois\n\nOutro parágrafo.");
  });

  it("aceita número com três níveis", () => {
    const r = parsearDocumento("# T\n\n## 10.2.1 Sub\nTexto.\n", "t.md");
    expect(r.itens[0]).toEqual({ numero: "10.2.1", titulo: "Sub", texto: "Texto." });
  });

  describe("erros", () => {
    const casos: Array<[string, string]> = [
      ["sem título", "## 1.1 A\nTexto.\n"],
      ["item sem número", "# T\n\n## Sem número\nTexto.\n"],
      ["nenhum item", "# T\n\nSó cabeçalho.\n"],
      ["item repetido", "# T\n\n## 1.1 A\nUm.\n\n## 1.1 B\nDois.\n"],
      ["item sem texto", "# T\n\n## 1.1 A\n\n## 1.2 B\nTexto.\n"],
    ];
    it.each(casos)("%s", (_nome, md) => {
      expect(() => parsearDocumento(md, "arquivo-x.md")).toThrow(ErroCorpus);
      expect(() => parsearDocumento(md, "arquivo-x.md")).toThrow(/arquivo-x\.md/);
    });
  });
});
