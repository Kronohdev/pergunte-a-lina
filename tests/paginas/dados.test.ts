import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obterPaginaFonte, obterUltimaAvaliacaoPublica, obterVigencias } from "@/lib/paginas/dados";

const TRECHO = "a partir de 30 dias corridos após a aquisição";

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("obterVigencias", () => {
  it("lê o manifesto", () => {
    expect(obterVigencias()["regulamento-v2"]).toEqual({
      inicio: "2026-10-01",
      fim: "2026-12-31",
      versao: "2.0",
      familia: "regulamento",
      titulo: "Regulamento da Estrutura Horizonte",
    });
  });
});

describe("obterPaginaFonte", () => {
  it("devolve documento, versões e faixas do trecho", async () => {
    const p = await obterPaginaFonte("regulamento-v2", { item: "7.2", trecho: TRECHO, data: "2026-11-29" });
    expect(p).not.toBeNull();
    expect(p!.situacao).toBe("vigente");
    expect(p!.alvo?.existe).toBe(true);
    expect(p!.alvo?.faixas).toHaveLength(1);
    expect(p!.versoes.map((v) => v.id)).toEqual(["regulamento-v1", "regulamento-v2", "regulamento-v3"]);
    expect(p!.documento.origem).toBe("corpus");
  });

  it("calcula a situação pela data", async () => {
    expect((await obterPaginaFonte("regulamento-v2", { data: "2026-09-15" }))!.situacao).toBe("futura");
    expect((await obterPaginaFonte("regulamento-v1", { data: "2026-11-29" }))!.situacao).toBe("antiga");
    const p = await obterPaginaFonte("regulamento-v2", { data: "2026-02-30" });
    expect(p).not.toBeNull();
    expect(p!.data_referencia).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("trata o alvo", async () => {
    const a = await obterPaginaFonte("regulamento-v2", { item: "99.9" });
    expect(a!.alvo).toMatchObject({ existe: false, faixas: null });
    const b = await obterPaginaFonte("regulamento-v2", { item: "7.2", trecho: "texto que não existe no item" });
    expect(b!.alvo).toMatchObject({ existe: true, faixas: null });
    const c = await obterPaginaFonte("regulamento-v2", {});
    expect(c!.alvo).toBeNull();
  });

  it("ordena os itens pelo número natural", async () => {
    const p = await obterPaginaFonte("regulamento-v2", {});
    const nums = p!.itens.map((i) => i.numero.split(".").map(Number));
    for (let i = 1; i < nums.length; i++) {
      const [a, b] = [nums[i - 1], nums[i]];
      expect(a[0] < b[0] || (a[0] === b[0] && (a[1] ?? 0) <= (b[1] ?? 0))).toBe(true);
    }
  });

  it("rejeita ids inexistentes ou perigosos", async () => {
    expect(await obterPaginaFonte("nao-existe", {})).toBeNull();
    expect(await obterPaginaFonte("../etc/passwd", {})).toBeNull();
  });
});

describe("obterUltimaAvaliacaoPublica", () => {
  it("lê o arquivo mais recente", async () => {
    const a = await obterUltimaAvaliacaoPublica();
    expect(a).not.toBeNull();
    expect(a!.fonte).toBe("arquivo");
    expect(a!.resultados.length).toBe(a!.resumo.total_perguntas);
  });
});
