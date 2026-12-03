import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const versaoBase: string = JSON.parse(
  readFileSync(path.join(process.cwd(), "corpus", "manifesto.json"), "utf8").replace(/^\uFEFF/, ""),
).versao_base;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("GET /api/saude", () => {
  it("sem variáveis: tudo ausente, 200, no-store", async () => {
    for (const n of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"]) {
      vi.stubEnv(n, "");
    }
    vi.resetModules();
    const { GET } = await import("@/app/api/saude/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      supabase: "ausente",
      deepseek: "ausente",
      versao_base: versaoBase,
    });
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("com variáveis: configurado e sem vazar valores", async () => {
    const valores = {
      SUPABASE_URL: "https://segredo-url-teste.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "segredo-chave-servico-teste",
      DEEPSEEK_API_KEY: "segredo-chave-deepseek-teste",
      DEEPSEEK_MODEL: "segredo-modelo-teste",
    };
    for (const [n, v] of Object.entries(valores)) vi.stubEnv(n, v);
    vi.resetModules();
    const { GET } = await import("@/app/api/saude/route");
    const res = await GET();
    const texto = await res.text();
    const corpo = JSON.parse(texto);
    expect(corpo.supabase).toBe("configurado");
    expect(corpo.deepseek).toBe("configurado");
    for (const v of Object.values(valores)) expect(texto).not.toContain(v);
  });
});
