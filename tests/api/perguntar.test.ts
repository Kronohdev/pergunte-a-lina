import { beforeEach, describe, expect, it, vi } from "vitest";
import { EQUIPE_LINA, MENSAGENS_ERRO, TIPO_FLUXO_PERGUNTA, type EventoPergunta, type ResultadoNucleo } from "@/lib/contratos";

const m = vi.hoisted(() => ({
  supabaseConfigurado: vi.fn(),
  obterSupabase: vi.fn(),
  lerConfigDeepseek: vi.fn(),
  executarNucleo: vi.fn(),
  criarDependenciasPadrao: vi.fn(),
  verificarLimites: vi.fn(),
  registrarPergunta: vi.fn(),
  criarEntradaFila: vi.fn(),
  extrairIp: vi.fn(),
  hashIp: vi.fn(),
}));

// after() só existe dentro de uma requisição do Next: nos testes, executa na hora.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => void fn(),
}));
vi.mock("@/lib/supabase/servidor", () => ({
  supabaseConfigurado: m.supabaseConfigurado,
  obterSupabase: m.obterSupabase,
}));
vi.mock("@/lib/env", () => ({ lerConfigDeepseek: m.lerConfigDeepseek }));
vi.mock("@/lib/nucleo/nucleo", () => ({
  executarNucleo: m.executarNucleo,
  criarDependenciasPadrao: m.criarDependenciasPadrao,
}));
vi.mock("@/lib/api/persistencia", () => ({
  verificarLimites: m.verificarLimites,
  registrarPergunta: m.registrarPergunta,
  criarEntradaFila: m.criarEntradaFila,
  extrairIp: m.extrairIp,
  hashIp: m.hashIp,
}));

function resultado(p: Partial<ResultadoNucleo> = {}): ResultadoNucleo {
  const verificacao = {
    status: "conferida" as const,
    total: 1,
    validas: 1,
    invalidas: 0,
    citacoes: [],
  };
  return {
    acao: "responder",
    texto: "Sim, a partir de 30 dias corridos.",
    citacoes: [
      {
        documento_id: "regulamento-v2",
        arquivo: "regulamento-v2.md",
        titulo_documento: "Regulamento — FICTÍCIO",
        versao: "2.0",
        numero_item: "7.2",
        trecho: "O pedido de resgate pode ser apresentado a partir de 30 dias corridos",
      },
    ],
    data_referencia: "2026-10-28",
    pose: "explicando",
    motivo_encaminhamento: null,
    aviso: null,
    etapas: [
      { id: "buscando", rotulo: "Buscando", detalhe: "3 trechos", ok: true, duracao_ms: 5 },
      { id: "conferindo_fonte", rotulo: "Conferindo", detalhe: "1 de 1", ok: true, duracao_ms: 1 },
    ],
    equipe: EQUIPE_LINA.map((m, i) => ({ id: m.id, ok: true, duracao_ms: i, detalhe: "ok" })),
    verificacao,
    sinais: {
      pergunta: { suspeita: false, sinais: [] },
      documentos: [],
      modelo_sinalizou: false,
      origem_modelo: null,
      verificacao,
      modo_busca: "rpc",
    },
    manipulacao_detectada: false,
    acao_modelo: "responder",
    itens_recuperados: [],
    modo_busca: "rpc",
    modelo: "modelo-secreto",
    latencia_ms: 123,
    erro: "erro-interno-secreto",
    ...p,
  };
}

async function postar(corpo: unknown, headers: Record<string, string> = {}) {
  const { POST } = await import("@/app/api/perguntar/route");
  const body = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  return POST(new Request("http://x/api/perguntar", { method: "POST", body, headers }));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.supabaseConfigurado.mockReturnValue(true);
  m.obterSupabase.mockReturnValue({});
  m.lerConfigDeepseek.mockReturnValue({ chave: "k", modelo: "mod" });
  m.verificarLimites.mockResolvedValue({ permitido: true });
  m.extrairIp.mockReturnValue("1.2.3.4");
  m.hashIp.mockReturnValue("hash");
  m.criarDependenciasPadrao.mockReturnValue({});
  m.executarNucleo.mockResolvedValue(resultado());
  m.registrarPergunta.mockResolvedValue("11111111-1111-1111-1111-111111111111");
  m.criarEntradaFila.mockResolvedValue({ id: "abcdef12-0000-0000-0000-000000000000", protocolo: "LINA-ABCDEF" });
});

describe("POST /api/perguntar", () => {
  it("sem configuração: 503 configuracao_ausente e núcleo não chamado", async () => {
    m.supabaseConfigurado.mockReturnValue(false);
    const res = await postar({ pergunta: "Qual o prazo de resgate?" });
    expect(res.status).toBe(503);
    expect((await res.json()).codigo).toBe("configuracao_ausente");
    expect(m.executarNucleo).not.toHaveBeenCalled();

    m.supabaseConfigurado.mockReturnValue(true);
    m.lerConfigDeepseek.mockReturnValue(null);
    const res2 = await postar({ pergunta: "Qual o prazo de resgate?" });
    expect(res2.status).toBe(503);
    expect(m.executarNucleo).not.toHaveBeenCalled();
  });

  it("corpo não JSON: 400", async () => {
    const res = await postar("isso não é json");
    expect(res.status).toBe(400);
    expect((await res.json()).erro).toBe(MENSAGENS_ERRO.CORPO_INVALIDO);
    expect(m.executarNucleo).not.toHaveBeenCalled();
  });

  it("corpo maior que 4000 bytes: 400 CORPO_GRANDE", async () => {
    const res = await postar(JSON.stringify({ pergunta: "a".repeat(4100) }));
    expect(res.status).toBe(400);
    expect((await res.json()).erro).toBe(MENSAGENS_ERRO.CORPO_GRANDE);
    expect(m.executarNucleo).not.toHaveBeenCalled();
  });

  it("pergunta vazia: 400 entrada_invalida", async () => {
    const res = await postar({ pergunta: "   " });
    expect(res.status).toBe(400);
    expect((await res.json()).codigo).toBe("entrada_invalida");
    expect(m.executarNucleo).not.toHaveBeenCalled();
  });

  it("limite por IP: 429 com Retry-After e núcleo não chamado", async () => {
    m.verificarLimites.mockResolvedValue({
      permitido: false,
      escopo: "ip",
      reinicia_em: new Date(Date.now() + 30_000).toISOString(),
    });
    const res = await postar({ pergunta: "Qual o prazo de resgate?" });
    expect(res.status).toBe(429);
    const corpo = await res.json();
    expect(corpo.codigo).toBe("limite_excedido");
    expect(corpo.erro).toBe(MENSAGENS_ERRO.LIMITE_IP);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
    expect(m.executarNucleo).not.toHaveBeenCalled();
  });

  it("responder: 200 com todos os campos de RespostaLina e sem campos internos", async () => {
    const res = await postar({ pergunta: "Posso pedir resgate antes de 30 dias?", data_referencia: "2026-10-28" });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const corpo = await res.json();
    expect(Object.keys(corpo).sort()).toEqual(
      [
        "acao",
        "aviso",
        "citacoes",
        "data_referencia",
        "encaminhamento",
        "equipe",
        "etapas",
        "manipulacao_detectada",
        "pergunta_id",
        "pose",
        "relacionadas",
        "texto",
        "verificacao",
      ].sort(),
    );
    expect(corpo.acao).toBe("responder");
    expect(corpo.relacionadas.length).toBeLessThanOrEqual(3);
    expect(corpo.encaminhamento).toBeNull();
    // Sem encaminhamento, o id é gerado na rota e o log é gravado depois, com esse id.
    expect(corpo.pergunta_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(m.registrarPergunta).toHaveBeenCalledTimes(1);
    expect(m.registrarPergunta.mock.calls[0][1]).toMatchObject({ id: corpo.pergunta_id });
    expect(corpo.equipe.map((p: { id: string }) => p.id)).toEqual(EQUIPE_LINA.map((x) => x.id));
    expect(corpo.verificacao).toEqual({ status: "conferida", conferidas: 1, bloqueadas: 0 });
    for (const proibido of ["sinais", "erro", "modelo", "itens_recuperados"]) expect(corpo).not.toHaveProperty(proibido);
    expect(JSON.stringify(corpo)).not.toContain("modelo-secreto");
    expect(JSON.stringify(corpo)).not.toContain("erro-interno-secreto");
    expect(m.criarEntradaFila).not.toHaveBeenCalled();
  });

  it("abster_e_encaminhar: cria entrada na fila com o motivo do núcleo", async () => {
    m.executarNucleo.mockResolvedValue(
      resultado({ acao: "abster_e_encaminhar", motivo_encaminhamento: "regra_manda_encaminhar", citacoes: [], pose: "alerta" }),
    );
    const res = await postar({ pergunta: "Qual o imposto de renda?" });
    const corpo = await res.json();
    expect(res.status).toBe(200);
    expect(m.criarEntradaFila).toHaveBeenCalledTimes(1);
    expect(m.criarEntradaFila.mock.calls[0][1]).toMatchObject({
      motivo: "regra_manda_encaminhar",
      pergunta: "Qual o imposto de renda?",
      pergunta_id: "11111111-1111-1111-1111-111111111111",
    });
    expect(corpo.encaminhamento).toEqual({
      fila_id: "abcdef12-0000-0000-0000-000000000000",
      protocolo: "LINA-ABCDEF",
      motivo: "regra_manda_encaminhar",
    });
  });

  it("registrarPergunta e criarEntradaFila devolvendo null (encaminhamento): segue com 200 e campos nulos", async () => {
    m.registrarPergunta.mockResolvedValue(null);
    m.criarEntradaFila.mockResolvedValue(null);
    m.executarNucleo.mockResolvedValue(
      resultado({ acao: "abster_e_encaminhar", motivo_encaminhamento: "sem_evidencia", citacoes: [], pose: "alerta" }),
    );
    const res = await postar({ pergunta: "Qual o spread cobrado?" });
    expect(res.status).toBe(200);
    const corpo = await res.json();
    expect(corpo.pergunta_id).toBeNull();
    expect(corpo.encaminhamento).toEqual({ fila_id: null, protocolo: null, motivo: "sem_evidencia" });
  });

  it("executarNucleo lançando: 500 erro_interno com mensagem amigável", async () => {
    m.executarNucleo.mockRejectedValue(new Error("explodiu com segredo"));
    const res = await postar({ pergunta: "Qual o prazo de resgate?" });
    expect(res.status).toBe(500);
    const corpo = await res.json();
    expect(corpo.codigo).toBe("erro_interno");
    expect(corpo.erro).toBe(MENSAGENS_ERRO.INTERNO);
    expect(JSON.stringify(corpo)).not.toContain("segredo");
  });

  it("sem Accept NDJSON: resposta JSON única", async () => {
    const res = await postar({ pergunta: "Qual o prazo de resgate?" });
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(typeof (await res.json()).texto).toBe("string");
  });

  it("Accept NDJSON: linhas JSON válidas, passos em tempo real e linha final 'resposta' com equipe", async () => {
    m.executarNucleo.mockImplementation(async (entrada: { aoEvento?: (e: EventoPergunta) => void }) => {
      for (const membro of EQUIPE_LINA) {
        entrada.aoEvento?.({ tipo: "passo", passo: membro.id, estado: "comecou" });
        entrada.aoEvento?.({
          tipo: "passo",
          passo: membro.id,
          estado: "terminou",
          resultado: { id: membro.id, ok: true, duracao_ms: 1, detalhe: null },
        });
      }
      return resultado();
    });
    const res = await postar({ pergunta: "Qual o prazo de resgate?" }, { Accept: TIPO_FLUXO_PERGUNTA });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/x-ndjson; charset=utf-8");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("x-accel-buffering")).toBe("no");
    const linhas = (await res.text()).split("\n").filter(Boolean);
    const eventos = linhas.map((l) => JSON.parse(l) as EventoPergunta);
    expect(eventos).toHaveLength(11);
    expect(eventos.slice(0, 10).every((e) => e.tipo === "passo")).toBe(true);
    const ultimo = eventos[10];
    expect(ultimo.tipo).toBe("resposta");
    if (ultimo.tipo === "resposta") {
      expect(ultimo.resposta.equipe).toHaveLength(5);
      expect(ultimo.resposta.texto).toContain("30 dias");
      expect(JSON.stringify(ultimo)).not.toContain("modelo-secreto");
    }
  });

  it("Accept NDJSON: validação e rate limit continuam devolvendo JSON com status", async () => {
    const h = { Accept: TIPO_FLUXO_PERGUNTA };
    expect((await postar("não é json", h)).status).toBe(400);
    m.verificarLimites.mockResolvedValue({ permitido: false, escopo: "ip", reinicia_em: new Date(Date.now() + 5000).toISOString() });
    const res = await postar({ pergunta: "Qual o prazo de resgate?" }, h);
    expect(res.status).toBe(429);
    expect(res.headers.get("content-type")).toContain("application/json");
  });

  it("Accept NDJSON: falha do núcleo vira linha final de erro amigável", async () => {
    m.executarNucleo.mockRejectedValue(new Error("explodiu com segredo"));
    const res = await postar({ pergunta: "Qual o prazo de resgate?" }, { Accept: TIPO_FLUXO_PERGUNTA });
    const texto = await res.text();
    const ultimo = JSON.parse(texto.trim().split("\n").pop() as string) as EventoPergunta;
    expect(ultimo).toEqual({ tipo: "erro", erro: MENSAGENS_ERRO.INTERNO, codigo: "erro_interno" });
    expect(texto).not.toContain("segredo");
  });
});
