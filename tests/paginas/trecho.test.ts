import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { localizarTrecho } from "@/lib/paginas/trecho";

const md = readFileSync(path.join(process.cwd(), "corpus", "regulamento-v2.md"), "utf8");
const texto72 = /^## 7\.2[^\n]*\n([\s\S]*?)(?=\n## |\s*$)/m.exec(md)![1].trim();
const TRECHO = "a partir de 30 dias corridos após a aquisição";

describe("localizarTrecho", () => {
  it("acha o trecho exato", () => {
    const f = localizarTrecho(texto72, TRECHO);
    expect(f).toHaveLength(1);
    expect(texto72.slice(f![0].inicio, f![0].fim)).toBe(TRECHO);
  });

  it("ignora aspas, caixa e acento", () => {
    const f = localizarTrecho(texto72, "“A PARTIR DE 30 DIAS CORRIDOS APOS A AQUISICAO”");
    expect(f).toEqual(localizarTrecho(texto72, TRECHO));
    expect(f).not.toBeNull();
  });

  it("aceita dois fragmentos com reticências", () => {
    const f = localizarTrecho(texto72, "pedido de resgate pode (...) não uma promessa de liquidação");
    expect(f).toHaveLength(2);
    expect(f![0].fim).toBeLessThanOrEqual(f![1].inicio);
  });

  it("rejeita casos inválidos", () => {
    expect(localizarTrecho(texto72, "texto que não existe no item")).toBeNull();
    expect(localizarTrecho(texto72, "não uma promessa de liquidação (...) pedido de resgate pode")).toBeNull();
    expect(localizarTrecho(texto72, "30 dias co")).toBeNull();
    expect(localizarTrecho(texto72, "a".repeat(401))).toBeNull();
    expect(localizarTrecho(texto72, "")).toBeNull();
  });

  it("mantém índices corretos com emoji antes do trecho", () => {
    const t = "Olá 😀 mundo. " + texto72;
    const f = localizarTrecho(t, TRECHO);
    expect(f).toHaveLength(1);
    expect(t.slice(f![0].inicio, f![0].fim)).toBe(TRECHO);
  });
});
