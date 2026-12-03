import { describe, expect, it, vi } from "vitest";
import { DEEPSEEK_URL, LIMITES, type MensagemChat } from "@/lib/contratos";
import { ErroDeepseek, chamarDeepseek, gerarSaida } from "@/lib/nucleo/deepseek";
import { ErroSaidaModelo } from "@/lib/nucleo/prompt";

const CHAVE = "sk-chave-de-teste-123456";
const config = { chave: CHAVE, modelo: "modelo-teste" };
const mensagens: MensagemChat[] = [
  { role: "system", content: "s" },
  { role: "user", content: "u" },
];

function resp(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
}
const completar = (conteudo: string, model = "deepseek-flash") =>
  resp(200, { model, choices: [{ message: { content: conteudo } }], usage: { prompt_tokens: 10, completion_tokens: 5 } });

const saidaValida = JSON.stringify({
  acao: "abster_e_encaminhar",
  motivo: "sem_evidencia",
  resposta: "A base não cobre isso.",
  citacoes: [],
  tentativa_manipulacao: false,
  origem_manipulacao: null,
});

function falso(...respostas: Array<Response | Error>) {
  const f = vi.fn();
  for (const r of respostas) {
    if (r instanceof Error) f.mockRejectedValueOnce(r);
    else f.mockResolvedValueOnce(r);
  }
  return f;
}

describe("chamarDeepseek", () => {
  it("envia o corpo, a URL e o cabeçalho esperados", async () => {
    const f = falso(completar("{}"));
    const r = await chamarDeepseek(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(DEEPSEEK_URL);
    expect(init.headers.Authorization).toBe(`Bearer ${CHAVE}`);
    const corpo = JSON.parse(init.body);
    expect(corpo).toMatchObject({
      model: "modelo-teste",
      temperature: 0,
      response_format: { type: "json_object" },
      stream: false,
      max_tokens: LIMITES.DEEPSEEK_MAX_TOKENS,
      messages: mensagens,
    });
    expect(r.modelo).toBe("deepseek-flash");
    expect(r.tokens_entrada).toBe(10);
    expect(r.tokens_saida).toBe(5);
  });

  it("500 e depois 200: sucesso com 2 chamadas", async () => {
    const f = falso(resp(500, {}), completar("{}"));
    const r = await chamarDeepseek(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 });
    expect(f).toHaveBeenCalledTimes(2);
    expect(r.conteudo).toBe("{}");
  });

  it("500 duas vezes: ErroDeepseek com status 500", async () => {
    const f = falso(resp(500, {}), resp(500, {}));
    const p = chamarDeepseek(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 });
    await expect(p).rejects.toBeInstanceOf(ErroDeepseek);
    await expect(p).rejects.toMatchObject({ status: 500 });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("401: ErroDeepseek com 1 chamada, sem vazar a chave", async () => {
    const f = falso(resp(401, { error: { message: `chave ${CHAVE} inválida` } }));
    let erro: unknown;
    try {
      await chamarDeepseek(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 });
    } catch (e) {
      erro = e;
    }
    expect(erro).toBeInstanceOf(ErroDeepseek);
    expect((erro as ErroDeepseek).status).toBe(401);
    expect((erro as ErroDeepseek).message).not.toContain(CHAVE);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("erro de rede nas duas tentativas: ErroDeepseek com status null", async () => {
    const f = falso(new Error("rede"), new Error("rede"));
    await expect(
      chamarDeepseek(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 }),
    ).rejects.toMatchObject({ status: null });
  });
});

describe("gerarSaida", () => {
  it("conteúdo vazio e depois JSON válido: sucesso com 2 chamadas e modelo da resposta", async () => {
    const f = falso(completar("", "modelo-a"), completar(saidaValida, "modelo-b"));
    const r = await gerarSaida(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 });
    expect(f).toHaveBeenCalledTimes(2);
    expect(r.saida.acao).toBe("abster_e_encaminhar");
    expect(r.modelo).toBe("modelo-b");
  });

  it("inválido duas vezes: ErroSaidaModelo", async () => {
    const f = falso(completar("nao json"), completar("{tambem nao"));
    await expect(
      gerarSaida(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 }),
    ).rejects.toBeInstanceOf(ErroSaidaModelo);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("modelo vem do campo model da resposta", async () => {
    const f = falso(completar(saidaValida, "deepseek-flash"));
    const r = await gerarSaida(mensagens, config, { fetch: f as unknown as typeof fetch, esperaMs: 0 });
    expect(r.modelo).toBe("deepseek-flash");
    expect(f).toHaveBeenCalledTimes(1);
  });
});
