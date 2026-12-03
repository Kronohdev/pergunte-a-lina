import { describe, expect, it } from "vitest";
import { lerConfigDeepseek, lerConfigSupabase } from "@/lib/env";

describe("lerConfigSupabase", () => {
  it("vazio -> null", () => {
    expect(lerConfigSupabase({})).toBeNull();
  });
  it("só URL -> null", () => {
    expect(lerConfigSupabase({ SUPABASE_URL: "https://x.supabase.co" })).toBeNull();
  });
  it("faz trim de URL e chave", () => {
    expect(
      lerConfigSupabase({ SUPABASE_URL: "  https://x.supabase.co  ", SUPABASE_SERVICE_ROLE_KEY: "  chave  " }),
    ).toEqual({ url: "https://x.supabase.co", chaveServico: "chave" });
  });
  it("URL vazia -> null", () => {
    expect(lerConfigSupabase({ SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "chave" })).toBeNull();
  });
  it("URL ftp -> null", () => {
    expect(lerConfigSupabase({ SUPABASE_URL: "ftp://x", SUPABASE_SERVICE_ROLE_KEY: "chave" })).toBeNull();
  });
  it("localhost http é aceito", () => {
    expect(
      lerConfigSupabase({ SUPABASE_URL: "http://localhost:54321", SUPABASE_SERVICE_ROLE_KEY: "chave" }),
    ).toEqual({ url: "http://localhost:54321", chaveServico: "chave" });
  });
});

describe("lerConfigDeepseek", () => {
  it("vazio -> null", () => {
    expect(lerConfigDeepseek({})).toBeNull();
  });
  it("só chave -> modelo padrão", () => {
    expect(lerConfigDeepseek({ DEEPSEEK_API_KEY: "k" })).toEqual({ chave: "k", modelo: "deepseek-chat" });
  });
  it("usa DEEPSEEK_MODEL quando definido", () => {
    expect(lerConfigDeepseek({ DEEPSEEK_API_KEY: "k", DEEPSEEK_MODEL: "deepseek-reasoner" })).toEqual({
      chave: "k",
      modelo: "deepseek-reasoner",
    });
  });
});
