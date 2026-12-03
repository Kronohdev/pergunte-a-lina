import { afterEach, describe, expect, it, vi } from "vitest";
import { MENSAGENS } from "@/lib/contratos";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("supabase/servidor", () => {
  it("sem credenciais: não configurado e obterSupabase lança ErroConfiguracao", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.resetModules();
    const m = await import("@/lib/supabase/servidor");
    expect(m.supabaseConfigurado()).toBe(false);
    let erro: unknown;
    try {
      m.obterSupabase();
    } catch (e) {
      erro = e;
    }
    expect(erro).toBeInstanceOf(m.ErroConfiguracao);
    expect((erro as Error).message).toBe(MENSAGENS.SUPABASE_AUSENTE);
    expect((erro as { codigo: string }).codigo).toBe("configuracao_ausente");
  });

  it("com credenciais: cria cliente sem rede e reaproveita", async () => {
    vi.stubEnv("SUPABASE_URL", "https://exemplo.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "chave-de-teste");
    vi.resetModules();
    const m = await import("@/lib/supabase/servidor");
    expect(m.supabaseConfigurado()).toBe(true);
    const a = m.obterSupabase();
    expect(typeof a.from).toBe("function");
    expect(m.obterSupabase()).toBe(a);
  });
});
