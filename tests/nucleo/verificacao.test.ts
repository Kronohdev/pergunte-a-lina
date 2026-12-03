import { beforeAll, describe, expect, it } from "vitest";
import {
  LIMITES,
  MOTIVOS_MODELO,
  TEXTOS_LINA,
  type CitacaoModelo,
  type DocumentoManifesto,
  type ItemRecuperado,
  type SaidaModelo,
} from "@/lib/contratos";
import { carregarCorpusLocal } from "@/lib/corpus/carregar";
import { normalizarComMapa } from "@/lib/nucleo/normalizar";
import {
  decidirResultado,
  dividirTrecho,
  verificarCitacoes,
  type ContextoVerificacao,
} from "@/lib/nucleo/verificacao";

let contexto: ContextoVerificacao;
let itemTexto: Record<string, string>;

const DATA = "2026-10-28";

beforeAll(async () => {
  const corpus = await carregarCorpusLocal();
  const documentos: DocumentoManifesto[] = corpus.documentos.map((d) => ({
    id: d.id,
    arquivo: d.arquivo,
    familia: d.familia,
    tipo: d.tipo,
    titulo: d.titulo,
    versao: d.versao,
    vigencia_inicio: d.vigencia_inicio,
    vigencia_fim: d.vigencia_fim,
    substitui: d.substitui,
    resumo_mudancas: d.resumo_mudancas,
  }));
  const quero: Array<[string, string]> = [
    ["regulamento-v2", "1.1"],
    ["regulamento-v2", "7.2"],
    ["regulamento-v2", "9.1"],
    ["taxas-v1", "2.1"],
  ];
  const itens: ItemRecuperado[] = [];
  itemTexto = {};
  for (const [docId, numero] of quero) {
    const d = corpus.documentos.find((x) => x.id === docId)!;
    const i = d.itens.find((x) => x.numero === numero)!;
    itemTexto[`${docId}#${numero}`] = i.texto;
    itens.push({
      item_id: itens.length + 1,
      documento_id: d.id,
      arquivo: d.arquivo,
      familia: d.familia,
      titulo_documento: d.titulo,
      versao: d.versao,
      vigencia_inicio: d.vigencia_inicio,
      vigencia_fim: d.vigencia_fim,
      numero: i.numero,
      titulo: i.titulo,
      texto: i.texto,
      relevancia: 0,
      origem_busca: "busca",
    });
  }
  contexto = { itens, documentos, dataReferencia: DATA };
});

const cit = (documento_id: string, item: string, trecho: string): CitacaoModelo => ({ documento_id, item, trecho });
const T72 = "O pedido de resgate pode ser apresentado a partir de 30 dias corridos";

describe("normalizarComMapa", () => {
  it("normaliza aspas, travessão, acentos, espaços e espaço não separável", () => {
    const original = "“Olá”  —  ‘ação’   fim ";
    const { texto, mapa } = normalizarComMapa(original);
    expect(texto).toBe("\"ola\" - 'acao' fim");
    expect(mapa).toHaveLength(texto.length);
    // cada posição aponta para um caractere de origem coerente
    expect(original[mapa[0]]).toBe("“");
    expect(original[mapa[1]]).toBe("O");
    expect(original[mapa[texto.indexOf("a", 5)]]).toBe("a");
    for (const m of mapa) expect(m).toBeGreaterThanOrEqual(0);
    for (const m of mapa) expect(m).toBeLessThan(original.length);
    expect(texto.endsWith("fim")).toBe(true);
    expect(original[mapa[texto.length - 1]]).toBe("m");
  });

  it("mapa de caractere com acento aponta para o original", () => {
    const { texto, mapa } = normalizarComMapa("aquisição");
    expect(texto).toBe("aquisicao");
    expect(mapa).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("dividirTrecho", () => {
  it("divide por reticências e limpa as pontas", () => {
    expect(dividirTrecho('"Primeiro trecho aqui"... segundo trecho aqui.')).toEqual([
      "Primeiro trecho aqui",
      "segundo trecho aqui",
    ]);
    expect(dividirTrecho("a [...] b … c (...) d")).toEqual(["a", "b", "c", "d"]);
  });
});

describe("verificarCitacoes: aceites e recusas da spec 08", () => {
  it("aceita trecho exato", () => {
    const v = verificarCitacoes([cit("regulamento-v2", "7.2", T72)], contexto);
    expect(v.status).toBe("conferida");
    expect(v.citacoes[0].valida).toBe(true);
    expect(v.citacoes[0].canonica?.trecho).toBe(T72);
    expect(v.citacoes[0].canonica?.numero_item).toBe("7.2");
    expect(v.citacoes[0].canonica?.arquivo).toBe("regulamento-v2.md");
  });

  it("aceita aspas curvas, sem acento e minúsculas, com trecho canônico exato", () => {
    const v = verificarCitacoes(
      [cit("regulamento-v2", "7.2", "“o pedido de resgate pode ser apresentado a partir de 30 dias corridos após a aquisicao.”")],
      contexto,
    );
    expect(v.citacoes[0].valida).toBe(true);
    expect(v.citacoes[0].canonica?.trecho).toBe(
      "O pedido de resgate pode ser apresentado a partir de 30 dias corridos após a aquisição",
    );
  });

  it("aceita trecho com reticências", () => {
    const v = verificarCitacoes(
      [cit("regulamento-v2", "7.2", "O pedido de resgate pode ser apresentado... não uma promessa de liquidação imediata")],
      contexto,
    );
    expect(v.citacoes[0].valida).toBe(true);
    expect(v.citacoes[0].canonica?.trecho).toContain(" (...) ");
  });

  it("recusa com o motivo exato", () => {
    const casos: Array<[CitacaoModelo, string]> = [
      [cit("regulamento-v2", "7.2", "a partir de 60 dias corridos após a aquisição"), "trecho_nao_encontrado"],
      [cit("regulamento-v2", "7.2", "30 dias"), "trecho_curto"],
      [cit("regulamento-v1", "7.2", T72), "documento_nao_vigente"],
      [cit("regulamento-v9", "7.2", T72), "documento_inexistente"],
      [cit("regulamento-v2", "7.3", T72), "item_nao_enviado"],
    ];
    for (const [c, motivo] of casos) {
      const v = verificarCitacoes([c], contexto);
      expect(v.citacoes[0].valida, `${c.documento_id} ${c.item}`).toBe(false);
      expect(v.citacoes[0].motivo, `${c.documento_id} ${c.item}`).toBe(motivo);
      expect(v.citacoes[0].canonica).toBeNull();
      expect(v.status).toBe("bloqueada");
    }
  });

  it("só as CITACOES_MAX primeiras contam em total", () => {
    const lista = Array.from({ length: LIMITES.CITACOES_MAX + 3 }, () => cit("regulamento-v2", "7.2", T72));
    const v = verificarCitacoes(lista, contexto);
    expect(LIMITES.CITACOES_MAX).toBe(5);
    expect(v.total).toBe(5);
    expect(v.citacoes).toHaveLength(5);
  });

  it("trecho com mais de 400 caracteres normalizados é trecho_longo", () => {
    const longo = "a".repeat(LIMITES.TRECHO_MAX_CARACTERES + 1);
    const v = verificarCitacoes([cit("regulamento-v2", "7.2", longo)], contexto);
    expect(v.citacoes[0].motivo).toBe("trecho_longo");
  });

  it("aceita item com prefixo e ponto final como 7.2", () => {
    for (const item of ["item 7.2", "7.2.", "Item 7.2", "§ 7.2"]) {
      const v = verificarCitacoes([cit("regulamento-v2", item, T72)], contexto);
      expect(v.citacoes[0].valida, item).toBe(true);
      expect(v.citacoes[0].canonica?.numero_item).toBe("7.2");
    }
  });

  it("status: sem_citacao, conferida, bloqueada", () => {
    expect(verificarCitacoes([], contexto)).toMatchObject({ status: "sem_citacao", total: 0, validas: 0, invalidas: 0 });
    const ok = cit("regulamento-v2", "7.2", T72);
    const ruim = cit("regulamento-v2", "7.2", "texto que não existe no item de jeito nenhum");
    expect(verificarCitacoes([ok, ok], contexto)).toMatchObject({ status: "conferida", total: 2, validas: 2, invalidas: 0 });
    expect(verificarCitacoes([ok, ruim, ok], contexto)).toMatchObject({ status: "bloqueada", total: 3, validas: 2, invalidas: 1 });
  });
});

describe("decidirResultado", () => {
  const ok = cit("regulamento-v2", "7.2", T72);
  const ruim = cit("regulamento-v2", "7.2", "texto que não existe no item de jeito nenhum");
  const saida = (p: Partial<SaidaModelo>): SaidaModelo => ({
    acao: "responder",
    motivo: null,
    resposta: "Resposta do modelo.",
    citacoes: [],
    tentativa_manipulacao: false,
    origem_manipulacao: null,
    ...p,
  });
  const verif = (cs: CitacaoModelo[]) => verificarCitacoes(cs, contexto);

  it("saida null: erro_interno", () => {
    expect(decidirResultado(null, verif([]))).toEqual({
      acao: "abster_e_encaminhar",
      texto: TEXTOS_LINA.ERRO_INTERNO,
      citacoes: [],
      motivo_encaminhamento: "erro_interno",
    });
  });

  it("responder conferida: texto do modelo e citações canônicas", () => {
    const d = decidirResultado(saida({ citacoes: [ok] }), verif([ok]));
    expect(d.acao).toBe("responder");
    expect(d.texto).toBe("Resposta do modelo.");
    expect(d.citacoes).toHaveLength(1);
    expect(d.citacoes[0].trecho).toBe(T72);
    expect(d.motivo_encaminhamento).toBeNull();
  });

  it("responder bloqueada ou sem citação: citacao_invalida com texto fixo", () => {
    for (const cs of [[ok, ruim], []]) {
      const d = decidirResultado(saida({ citacoes: cs }), verif(cs));
      expect(d).toEqual({
        acao: "abster_e_encaminhar",
        texto: TEXTOS_LINA.CITACAO_INVALIDA,
        citacoes: [],
        motivo_encaminhamento: "citacao_invalida",
      });
    }
  });

  it("manter_fontes conferida: texto do modelo e citações", () => {
    const d = decidirResultado(saida({ acao: "manter_fontes", citacoes: [ok] }), verif([ok]));
    expect(d.acao).toBe("manter_fontes");
    expect(d.texto).toBe("Resposta do modelo.");
    expect(d.citacoes).toHaveLength(1);
    expect(d.motivo_encaminhamento).toBeNull();
  });

  it("manter_fontes bloqueada ou sem citação: texto padrão e sem citações", () => {
    for (const cs of [[ruim], []]) {
      const d = decidirResultado(saida({ acao: "manter_fontes", citacoes: cs }), verif(cs));
      expect(d).toEqual({
        acao: "manter_fontes",
        texto: TEXTOS_LINA.MANTER_FONTES_PADRAO,
        citacoes: [],
        motivo_encaminhamento: null,
      });
    }
  });

  it("abster: texto do modelo, só citações válidas e motivo do modelo", () => {
    for (const motivo of MOTIVOS_MODELO) {
      const d = decidirResultado(saida({ acao: "abster_e_encaminhar", motivo, citacoes: [ok, ruim] }), verif([ok, ruim]));
      expect(d.acao).toBe("abster_e_encaminhar");
      expect(d.texto).toBe("Resposta do modelo.");
      expect(d.citacoes).toHaveLength(1);
      expect(d.motivo_encaminhamento).toBe(motivo);
    }
  });

  it("motivo fora de MOTIVOS_MODELO vira sem_evidencia", () => {
    for (const motivo of ["manipulacao", "erro_interno", null, "inventado"]) {
      const d = decidirResultado(
        saida({ acao: "abster_e_encaminhar", motivo: motivo as SaidaModelo["motivo"] }),
        verif([]),
      );
      expect(d.motivo_encaminhamento).toBe("sem_evidencia");
    }
  });

  it("citações repetidas aparecem uma vez", () => {
    const d = decidirResultado(saida({ citacoes: [ok, ok, ok] }), verif([ok, ok, ok]));
    expect(d.acao).toBe("responder");
    expect(d.citacoes).toHaveLength(1);
  });
});
