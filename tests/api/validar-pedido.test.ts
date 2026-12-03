import { describe, expect, it } from "vitest";
import { MENSAGENS_ERRO } from "@/lib/contratos";
import { dataValida, hojeEmFuso, validarPedido } from "@/lib/api/validar-pedido";

const HOJE = "2026-11-29";

describe("hojeEmFuso", () => {
  it("usa o fuso de São Paulo", () => {
    expect(hojeEmFuso(new Date("2026-11-30T02:00:00Z"))).toBe("2026-11-29");
    expect(hojeEmFuso(new Date("2026-11-30T03:30:00Z"))).toBe("2026-11-30");
  });
});

describe("dataValida", () => {
  it("aceita dia existente e recusa o resto", () => {
    expect(dataValida("2026-02-28")).toBe(true);
    expect(dataValida("2026-02-30")).toBe(false);
    expect(dataValida("2026-13-01")).toBe(false);
    expect(dataValida("28/10/2026")).toBe(false);
  });
});

describe("validarPedido", () => {
  const erro = (corpo: unknown) => {
    const r = validarPedido(corpo, HOJE);
    expect(r.ok).toBe(false);
    return r.ok ? "" : r.erro;
  };

  it("corpo que não é objeto", () => {
    for (const c of [null, "texto", 42, [], undefined]) expect(erro(c)).toBe(MENSAGENS_ERRO.CORPO_INVALIDO);
  });

  it("pergunta ausente ou não textual", () => {
    expect(erro({})).toBe(MENSAGENS_ERRO.PERGUNTA_AUSENTE);
    expect(erro({ pergunta: 5 })).toBe(MENSAGENS_ERRO.PERGUNTA_AUSENTE);
    expect(erro({ pergunta: "    " })).toBe(MENSAGENS_ERRO.PERGUNTA_AUSENTE);
  });

  it("pergunta curta", () => {
    expect(erro({ pergunta: "ab" })).toBe(MENSAGENS_ERRO.PERGUNTA_CURTA);
  });

  it("500 caracteres passa e 501 não", () => {
    expect(validarPedido({ pergunta: "a".repeat(500) }, HOJE).ok).toBe(true);
    expect(erro({ pergunta: "a".repeat(501) })).toBe(MENSAGENS_ERRO.PERGUNTA_LONGA);
  });

  it("remove caracteres de controle e apara espaços", () => {
    const r = validarPedido({ pergunta: "  Olá\u0000 Lina\u0007!\u007F  " }, HOJE);
    expect(r.ok && r.pergunta).toBe("Olá Lina!");
  });

  it("data ausente, null ou vazia vira hoje", () => {
    for (const d of [undefined, null, ""]) {
      const r = validarPedido({ pergunta: "Qual o prazo?", data_referencia: d }, HOJE);
      expect(r.ok && r.data_referencia).toBe(HOJE);
    }
  });

  it("data válida na faixa é mantida", () => {
    const r = validarPedido({ pergunta: "Qual o prazo?", data_referencia: "2026-10-28" }, HOJE);
    expect(r.ok && r.data_referencia).toBe("2026-10-28");
  });

  it("data fora da faixa, inexistente ou de outro tipo é recusada", () => {
    for (const d of ["2025-12-31", "2028-01-01", "2026-02-30", "28/10/2026", 20261028]) {
      expect(erro({ pergunta: "Qual o prazo?", data_referencia: d }), String(d)).toBe(MENSAGENS_ERRO.DATA_INVALIDA);
    }
  });

  it("sessão inválida vira null; válida é mantida", () => {
    const ok = validarPedido({ pergunta: "Qual o prazo?", sessao: "abc_DEF-1234" }, HOJE);
    expect(ok.ok && ok.sessao).toBe("abc_DEF-1234");
    for (const s of ["curta", "com espaço aqui!", "a".repeat(65), 12345678, null]) {
      const r = validarPedido({ pergunta: "Qual o prazo?", sessao: s }, HOJE);
      expect(r.ok && r.sessao).toBeNull();
    }
  });
});
