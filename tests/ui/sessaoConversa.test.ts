import { describe, expect, it } from "vitest";
import {
  adicionarTroca,
  chaveCitacao,
  estadoDaResposta,
  lerConversa,
  nomesTransicaoUnicos,
  novoIdLocal,
  textoAnuncio,
} from "@/components/chat/sessaoConversa";
import type { Acao, Citacao, RespostaLina, TrocaConversa } from "@/lib/contratos";

function citacao(over: Partial<Citacao> = {}): Citacao {
  return {
    documento_id: "regulamento-v2",
    arquivo: "regulamento-v2.md",
    titulo_documento: "Regulamento — FICTÍCIO",
    versao: "2.0",
    numero_item: "7.2",
    trecho: "a partir de 30 dias corridos",
    ...over,
  };
}

function resposta(acao: Acao = "responder", citacoes: Citacao[] = []): RespostaLina {
  return {
    pergunta_id: null,
    acao,
    texto: "Ainda não.",
    citacoes,
    data_referencia: "2026-11-29",
    pose: "explicando",
    encaminhamento: null,
    aviso: null,
    etapas: [],
    equipe: [],
    verificacao: { status: "sem_citacao", conferidas: 0, bloqueadas: 0 },
    manipulacao_detectada: false,
  };
}

function troca(id: string, r: RespostaLina | null = resposta()): TrocaConversa {
  return {
    id,
    pergunta: "Posso pedir resgate?",
    data_referencia: "2026-11-29",
    resposta: r,
    erro: null,
    criado_em: "2026-11-29T12:00:00.000Z",
  };
}

describe("lerConversa", () => {
  it("entradas inválidas viram lista vazia", () => {
    expect(lerConversa(null)).toEqual([]);
    expect(lerConversa("{")).toEqual([]);
    expect(lerConversa("{}")).toEqual([]);
  });

  it("filtra itens malformados", () => {
    const bom = troca("a");
    const ruim = { ...troca("b"), data_referencia: "29/11/2026" };
    const semResposta = { id: "c", pergunta: "x", data_referencia: "2026-11-29", erro: null, criado_em: "t" };
    const lista = lerConversa(JSON.stringify([bom, ruim, semResposta, 7, null]));
    expect(lista.map((t) => t.id)).toEqual(["a"]);
  });

  it("aceita erro de rede e rejeita código desconhecido", () => {
    const off = { ...troca("a", null), erro: { codigo: "offline", mensagem: "x" } };
    const estranho = { ...troca("b", null), erro: { codigo: "banana", mensagem: "x" } };
    expect(lerConversa(JSON.stringify([off, estranho])).map((t) => t.id)).toEqual(["a"]);
  });

  it("mantém só as últimas 30", () => {
    const muitas = Array.from({ length: 35 }, (_, i) => troca(`t${i}`));
    const lida = lerConversa(JSON.stringify(muitas));
    expect(lida).toHaveLength(30);
    expect(lida[0].id).toBe("t5");
    expect(lida[29].id).toBe("t34");
  });
});

describe("adicionarTroca", () => {
  it("corta em 30", () => {
    let lista: TrocaConversa[] = [];
    for (let i = 0; i < 32; i++) lista = adicionarTroca(lista, troca(`t${i}`));
    expect(lista).toHaveLength(30);
    expect(lista[0].id).toBe("t2");
    expect(lista[29].id).toBe("t31");
  });
});

describe("novoIdLocal", () => {
  it("segue o formato local-12 caracteres", () => {
    expect(novoIdLocal()).toMatch(/^local-[a-z0-9]{12}$/);
    expect(novoIdLocal()).not.toBe(novoIdLocal());
  });
});

describe("nomesTransicaoUnicos", () => {
  it("só a última ocorrência do mesmo item recebe nome", () => {
    const trocas = [troca("a", resposta("responder", [citacao()])), troca("b", resposta("responder", [citacao()]))];
    const nomes = nomesTransicaoUnicos(trocas);
    expect(nomes.size).toBe(1);
    expect(nomes.get(chaveCitacao("b", 0))).toBe("cit-regulamento-v2-7-2");
    expect(nomes.has(chaveCitacao("a", 0))).toBe(false);
  });

  it("citações diferentes recebem nomes diferentes", () => {
    const trocas = [
      troca("a", resposta("responder", [citacao(), citacao({ numero_item: "9.1" })])),
      troca("b", resposta("responder", [citacao({ documento_id: "faq-v1" })])),
    ];
    const nomes = nomesTransicaoUnicos(trocas);
    expect(nomes.get(chaveCitacao("a", 0))).toBe("cit-regulamento-v2-7-2");
    expect(nomes.get(chaveCitacao("a", 1))).toBe("cit-regulamento-v2-9-1");
    expect(nomes.get(chaveCitacao("b", 0))).toBe("cit-faq-v1-7-2");
  });
});

describe("estadoDaResposta", () => {
  it("mapeia as 3 ações", () => {
    expect(estadoDaResposta(resposta("responder"))).toBe("respondido");
    expect(estadoDaResposta(resposta("abster_e_encaminhar"))).toBe("encaminhado");
    expect(estadoDaResposta(resposta("manter_fontes"))).toBe("recusado");
  });
});

describe("textoAnuncio", () => {
  it("com citação", () => {
    expect(textoAnuncio(resposta("responder", [citacao()]))).toBe(
      "Resposta da Lina. Respondido com fonte. Ainda não. Fonte: Regulamento versão 2.0, item 7.2.",
    );
  });

  it("sem citação", () => {
    expect(textoAnuncio(resposta("manter_fontes"))).toBe("Resposta da Lina. Instrução recusada. Ainda não.");
  });
});
