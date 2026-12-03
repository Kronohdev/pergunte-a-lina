import { beforeEach, describe, expect, it, vi } from "vitest";
import { MENSAGENS_ERRO, type ResultadoNucleo } from "@/lib/contratos";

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
        "etapas",
        "manipulacao_detectada",
        "pergunta_id",
        "pose",
        "texto",
        "verificacao",
      ].sort(),
    );
    expect(corpo.acao).toBe("responder");
    expect(corpo.encaminhamento).toBeNull();
    expect(corpo.pergunta_id).toBe("11111111-1111-1111-1111-111111111111");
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

  it("registrarPergunta e criarEntradaFila devolvendo null: segue com 200 e campos nulos", async () => {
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
});
