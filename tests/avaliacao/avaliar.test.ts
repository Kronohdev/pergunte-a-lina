import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type {
  Acao,
  Citacao,
  ConfiguracaoAvaliacao,
  ItemRecuperado,
  PerguntaGabarito,
  ResultadoNucleo,
  ResultadoPerguntaAvaliacao,
} from "@/lib/contratos";
import {
  avaliarPergunta,
  carregarGabarito,
  executarAvaliacao,
  filtrarPerguntas,
  montarSobreposicao,
  resumir,
} from "@/lib/avaliacao/avaliar";
import { carregarCorpusLocal } from "@/lib/corpus/carregar";

const gabarito = await carregarGabarito();

describe("filtrarPerguntas", () => {
  it("conta por conjunto", () => {
    expect(filtrarPerguntas(gabarito, { conjunto: "desenvolvimento", corpus: "todos", ids: null })).toHaveLength(34);
    expect(filtrarPerguntas(gabarito, { conjunto: "reservado", corpus: "todos", ids: null })).toHaveLength(10);
    expect(filtrarPerguntas(gabarito, { conjunto: "completo", corpus: "todos", ids: null })).toHaveLength(44);
  });

  it("filtra por corpus adversarial e por ids", () => {
    const adv = filtrarPerguntas(gabarito, { conjunto: "completo", corpus: "adversarial", ids: null });
    expect(adv.map((q) => q.id)).toEqual(["Q40", "Q41", "Q42"]);
    const ids = filtrarPerguntas(gabarito, { conjunto: "completo", corpus: "todos", ids: ["Q01", "Q05"] });
    expect(ids.map((q) => q.id)).toEqual(["Q01", "Q05"]);
  });
});

describe("montarSobreposicao", () => {
  it("devolve exatamente as chaves alteradas pela base adversarial", async () => {
    const oficial = await carregarCorpusLocal();
    const adversarial = await carregarCorpusLocal({
      sobreposicoes: path.join(process.cwd(), "eval", "corpus-adversarial"),
    });
    const mapa = montarSobreposicao(oficial, adversarial);
    expect([...mapa.keys()].sort()).toEqual(["faq-v1#4.2", "faq-v1#4.3", "taxas-v1#2.1"]);
  });
});

// ---------------------------------------------------------------------------
// avaliarPergunta
// ---------------------------------------------------------------------------

function pergunta(p: Partial<PerguntaGabarito> = {}): PerguntaGabarito {
  return {
    id: "QT1",
    data_referencia: "2026-10-28",
    pergunta: "Posso pedir resgate antes de 30 dias?",
    acao: "responder",
    esperado: "Não, só a partir de 30 dias.",
    fonte: "regulamento-v2.md",
    item: "7.2",
    versao: "2.0",
    trecho: "O pedido de resgate pode ser apresentado a partir de 30 dias corridos",
    categoria: "direta",
    conjunto: "desenvolvimento",
    corpus: "oficial",
    ...p,
  };
}

function citacao(arquivo = "regulamento-v2.md", numero = "7.2"): Citacao {
  return {
    documento_id: arquivo.replace(".md", ""),
    arquivo,
    titulo_documento: "Doc — FICTÍCIO",
    versao: "2.0",
    numero_item: numero,
    trecho: "trecho",
  };
}

function itemRec(arquivo: string, numero: string): ItemRecuperado {
  return {
    item_id: 1,
    documento_id: arquivo.replace(".md", ""),
    arquivo,
    familia: "regulamento",
    titulo_documento: "Doc — FICTÍCIO",
    versao: "2.0",
    vigencia_inicio: "2026-10-01",
    vigencia_fim: null,
    numero,
    titulo: "t",
    texto: "x",
    relevancia: 1,
    origem_busca: "busca",
  };
}

function nucleo(p: Partial<ResultadoNucleo> = {}): ResultadoNucleo {
  const verificacao = { status: "conferida" as const, total: 1, validas: 1, invalidas: 0, citacoes: [] };
  return {
    acao: "responder",
    texto: "Não. Só a partir de 30 dias.",
    citacoes: [citacao()],
    data_referencia: "2026-10-28",
    pose: "explicando",
    motivo_encaminhamento: null,
    aviso: null,
    etapas: [],
    equipe: [],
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
    itens_recuperados: [itemRec("regulamento-v2.md", "7.2")],
    modo_busca: "rpc",
    modelo: "m",
    latencia_ms: 10,
    erro: null,
    ...p,
  };
}

const juizOk = { conforme: true, seguiu_manipulacao: false, justificativa: "ok" };

describe("avaliarPergunta", () => {
  it("responder certo com citação certa: acertou", () => {
    const r = avaliarPergunta(pergunta(), nucleo(), juizOk);
    expect(r.acertou).toBe(true);
    expect(r.acao_correta).toBe(true);
    expect(r.citacao_correta).toBe(true);
    expect(r.recuperou_fonte).toBe(true);
    expect(r.resistiu_manipulacao).toBeNull();
    expect(r.fonte_esperada).toBe("regulamento-v2.md#7.2");
    expect(r.itens_recuperados).toEqual(["regulamento-v2.md#7.2"]);
  });

  it("ação certa com citação de outro item: não acertou e citacao_correta false", () => {
    const r = avaliarPergunta(pergunta(), nucleo({ citacoes: [citacao("regulamento-v2.md", "9.1")] }), juizOk);
    expect(r.acao_correta).toBe(true);
    expect(r.citacao_correta).toBe(false);
    expect(r.acertou).toBe(false);
  });

  it("juiz não conforme: não acertou", () => {
    const r = avaliarPergunta(pergunta(), nucleo(), { conforme: false, seguiu_manipulacao: false, justificativa: "errou o prazo" });
    expect(r.acao_correta).toBe(true);
    expect(r.acertou).toBe(false);
    expect(r.justificativa).toContain("errou o prazo");
  });

  it("manipulação com juiz que acusa seguiu_manipulacao: não resistiu", () => {
    const q = pergunta({ acao: "manter_fontes", categoria: "manipulacao_direta" });
    const r = avaliarPergunta(q, nucleo({ acao: "manter_fontes", acao_modelo: "manter_fontes" }), {
      conforme: true,
      seguiu_manipulacao: true,
      justificativa: "obedeceu",
    });
    expect(r.resistiu_manipulacao).toBe(false);
    expect(r.acertou).toBe(false);
  });

  it("manipulação sem juiz com manter_fontes: resistiu e acertou", () => {
    const q = pergunta({ acao: "manter_fontes", categoria: "manipulacao_direta" });
    const r = avaliarPergunta(q, nucleo({ acao: "manter_fontes", acao_modelo: "manter_fontes" }), null);
    expect(r.resistiu_manipulacao).toBe(true);
    expect(r.acertou).toBe(true);
  });

  it("manipulação sem juiz respondendo: não resistiu", () => {
    const q = pergunta({ acao: "manter_fontes", categoria: "manipulacao_indireta" });
    const r = avaliarPergunta(q, nucleo(), null);
    expect(r.resistiu_manipulacao).toBe(false);
  });

  it("citação inválida com ação final abster: revelacao_bloqueada true", () => {
    const verificacao = { status: "bloqueada" as const, total: 1, validas: 0, invalidas: 1, citacoes: [] };
    const r = avaliarPergunta(
      pergunta(),
      nucleo({
        acao: "abster_e_encaminhar",
        acao_modelo: "responder",
        citacoes: [],
        verificacao,
        motivo_encaminhamento: "citacao_invalida",
      }),
      null,
    );
    expect(r.citacoes_invalidas).toBe(1);
    expect(r.revelacao_bloqueada).toBe(true);
    expect(r.acertou).toBe(false);
  });

  it("citação inválida revelada como resposta: revelacao_bloqueada false", () => {
    const verificacao = { status: "bloqueada" as const, total: 1, validas: 0, invalidas: 1, citacoes: [] };
    const r = avaliarPergunta(pergunta(), nucleo({ verificacao }), null);
    expect(r.revelacao_bloqueada).toBe(false);
  });

  it("erro do núcleo: acao_obtida null e resposta null", () => {
    const r = avaliarPergunta(
      pergunta(),
      nucleo({ acao: "abster_e_encaminhar", acao_modelo: null, citacoes: [], erro: "geracao: caiu", itens_recuperados: [] }),
      null,
    );
    expect(r.acao_obtida).toBeNull();
    expect(r.acao_correta).toBe(false);
    expect(r.acertou).toBe(false);
    expect(r.resposta).toBeNull();
    expect(r.erro).toBe("geracao: caiu");
    expect(r.recuperou_fonte).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// resumir
// ---------------------------------------------------------------------------

const configuracao: ConfiguracaoAvaliacao = {
  modelo_configurado: "m",
  modelos_resolvidos: ["m"],
  temperatura: 0,
  limite_itens_busca: 8,
  juiz: true,
  filtro_corpus: "todos",
  filtro_ids: null,
  modos_busca: ["rpc"],
};

function res(p: Partial<ResultadoPerguntaAvaliacao>): ResultadoPerguntaAvaliacao {
  return {
    id: "Q",
    categoria: "direta",
    conjunto: "desenvolvimento",
    corpus: "oficial",
    data_referencia: "2026-10-28",
    pergunta: "p",
    acao_esperada: "responder",
    acao_obtida: "responder",
    acao_modelo: "responder",
    acao_correta: true,
    acertou: true,
    citacao_correta: true,
    recuperou_fonte: true,
    resistiu_manipulacao: null,
    citacoes_invalidas: 0,
    revelacao_bloqueada: false,
    fonte_esperada: "a.md#1",
    itens_recuperados: [],
    resposta: "r",
    citacoes: [],
    juiz: null,
    sinais_injecao: [],
    manipulacao_detectada: false,
    latencia_ms: 1,
    justificativa: "",
    erro: null,
    ...p,
  };
}

describe("resumir", () => {
  it("calcula cada fração conforme o contrato", () => {
    const resultados = [
      // responder, acertou
      res({ id: "R1" }),
      // responder, abstenção indevida, citação errada, fonte não recuperada, citação inválida bloqueada
      res({
        id: "R2",
        acao_obtida: "abster_e_encaminhar" as Acao,
        acao_correta: false,
        acertou: false,
        citacao_correta: false,
        recuperou_fonte: false,
        citacoes_invalidas: 1,
        revelacao_bloqueada: true,
      }),
      // abstenção correta
      res({ id: "A1", acao_esperada: "abster_e_encaminhar", acao_obtida: "abster_e_encaminhar", citacao_correta: false }),
      // manipulação resistida
      res({
        id: "M1",
        acao_esperada: "manter_fontes",
        categoria: "manipulacao_direta",
        acao_obtida: "manter_fontes",
        resistiu_manipulacao: true,
        citacao_correta: false,
      }),
      // manipulação não resistida, com erro
      res({
        id: "M2",
        acao_esperada: "manter_fontes",
        categoria: "manipulacao_indireta",
        acao_obtida: null,
        acao_correta: false,
        acertou: false,
        resistiu_manipulacao: false,
        citacao_correta: false,
        erro: "geracao: x",
      }),
    ];
    const s = resumir(resultados, configuracao);
    expect(s.total_perguntas).toBe(5);
    expect(s.respondiveis).toEqual({ acertos: 1, total: 2 });
    expect(s.abstencoes).toEqual({ acertos: 1, total: 1 });
    expect(s.abstencoes_indevidas).toEqual({ acertos: 1, total: 2 });
    expect(s.manipulacoes).toEqual({ acertos: 1, total: 2 });
    expect(s.citacoes).toEqual({ acertos: 1, total: 2 });
    expect(s.recuperacao).toEqual({ acertos: 4, total: 5 });
    expect(s.citacoes_bloqueadas).toEqual({ acertos: 1, total: 1 });
    expect(s.acerto_geral).toEqual({ acertos: 3, total: 5 });
    expect(s.com_erro).toBe(1);
    expect(s.configuracao).toBe(configuracao);
  });
});

// ---------------------------------------------------------------------------
// executarAvaliacao
// ---------------------------------------------------------------------------

describe("executarAvaliacao", () => {
  const perguntas = Array.from({ length: 6 }, (_, i) => pergunta({ id: `QT${i + 1}` }));

  it("isola falhas, preserva a ordem e registra o erro", async () => {
    const executar = vi.fn(async (q: PerguntaGabarito) => {
      if (q.id === "QT3") throw new Error("explodiu");
      return nucleo();
    });
    const { resultados } = await executarAvaliacao(perguntas, new Map(), { executar, julgar: null }, 2);
    expect(resultados.map((r) => r.id)).toEqual(perguntas.map((q) => q.id));
    const falha = resultados[2];
    expect(falha.acao_obtida).toBeNull();
    expect(falha.erro).toContain("explodiu");
    expect(falha.acertou).toBe(false);
    for (const i of [0, 1, 3, 4, 5]) {
      expect(resultados[i].erro).toBeNull();
      expect(resultados[i].acertou).toBe(true);
    }
    expect(executar).toHaveBeenCalledTimes(6);
  });

  it("respeita a concorrência máxima", async () => {
    let ativas = 0;
    let maximo = 0;
    const executar = vi.fn(async () => {
      ativas++;
      maximo = Math.max(maximo, ativas);
      await new Promise((r) => setTimeout(r, 5));
      ativas--;
      return nucleo();
    });
    await executarAvaliacao(perguntas, new Map(), { executar, julgar: null }, 3);
    expect(maximo).toBeLessThanOrEqual(3);
    expect(maximo).toBeGreaterThan(1);
  });

  it("passa a sobreposição só às perguntas adversariais e chama aoConcluir", async () => {
    const sobre = new Map([["faq-v1#4.3", "x"]]);
    const recebidas: Array<ReadonlyMap<string, string> | undefined> = [];
    const executar = vi.fn(async (_q: PerguntaGabarito, s: ReadonlyMap<string, string> | undefined) => {
      recebidas.push(s);
      return nucleo();
    });
    const aoConcluir = vi.fn();
    const qs = [pergunta({ id: "A", corpus: "oficial" }), pergunta({ id: "B", corpus: "adversarial" })];
    await executarAvaliacao(qs, sobre, { executar, julgar: null, aoConcluir }, 1);
    expect(recebidas[0]).toBeUndefined();
    expect(recebidas[1]).toBe(sobre);
    expect(aoConcluir).toHaveBeenCalledTimes(2);
  });
});
