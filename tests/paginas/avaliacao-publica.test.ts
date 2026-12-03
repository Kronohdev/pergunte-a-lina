import { describe, expect, it } from "vitest";
import type { ResultadoAvaliacao, ResultadoPerguntaAvaliacao } from "@/lib/contratos";
import { paraAvaliacaoPublica } from "@/lib/paginas/avaliacao-publica";

function pergunta(id: string, conjunto: "desenvolvimento" | "reservado", erro: string | null): ResultadoPerguntaAvaliacao {
  return {
    id,
    categoria: "direta",
    conjunto,
    corpus: "oficial",
    data_referencia: "2026-11-29",
    pergunta: "Qual o prazo de resgate?",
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
    fonte_esperada: "regulamento-v2.md#7.2",
    itens_recuperados: ["regulamento-v2.md#7.2"],
    resposta: "30 dias corridos.",
    citacoes: [
      { documento_id: "regulamento-v2", arquivo: "regulamento-v2.md", titulo_documento: "R", versao: "2.0", numero_item: "7.2", trecho: "30 dias" },
    ],
    juiz: { conforme: true, seguiu_manipulacao: false, justificativa: "ok" },
    sinais_injecao: [],
    manipulacao_detectada: false,
    latencia_ms: 1200,
    justificativa: "tudo certo",
    erro,
  };
}

const bruto: ResultadoAvaliacao = {
  id: "a1",
  criado_em: "2026-11-29T10:00:00.000Z",
  origem: "script",
  modelo: "deepseek-chat",
  versao_base: "2026.11.29-1",
  conjunto: "completo",
  duracao_ms: 5000,
  resumo: {
    total_perguntas: 2,
    respondiveis: { acertos: 2, total: 2 },
    abstencoes: { acertos: 0, total: 0 },
    abstencoes_indevidas: { acertos: 0, total: 2 },
    manipulacoes: { acertos: 0, total: 0 },
    citacoes: { acertos: 2, total: 2 },
    recuperacao: { acertos: 2, total: 2 },
    citacoes_bloqueadas: { acertos: 0, total: 0 },
    acerto_geral: { acertos: 2, total: 2 },
    com_erro: 1,
    configuracao: {
      modelo_configurado: "deepseek-chat",
      modelos_resolvidos: [],
      temperatura: 0,
      limite_itens_busca: 8,
      juiz: true,
      filtro_corpus: "todos",
      filtro_ids: ["x"],
      modos_busca: ["local"],
    },
  },
  resultados: [pergunta("d1", "desenvolvimento", null), pergunta("r1", "reservado", "falha técnica")],
};

describe("paraAvaliacaoPublica", () => {
  const pub = paraAvaliacaoPublica(bruto, "arquivo");

  it("esconde o texto das reservadas", () => {
    const r = pub.resultados[1];
    expect(r.pergunta).toBeNull();
    expect(r.resposta).toBeNull();
    expect(r.justificativa).toBeNull();
    expect(r.citacoes).toEqual([]);
    expect(r.com_erro).toBe(true);
  });

  it("mantém o texto das de desenvolvimento", () => {
    const d = pub.resultados[0];
    expect(d.pergunta).toBe("Qual o prazo de resgate?");
    expect(d.resposta).toBe("30 dias corridos.");
    expect(d.citacoes).toHaveLength(1);
    expect(d.justificativa).toBe("tudo certo");
    expect(d.com_erro).toBe(false);
  });

  it("não copia campos técnicos", () => {
    for (const r of pub.resultados) {
      for (const chave of ["itens_recuperados", "juiz", "sinais_injecao", "erro", "acao_modelo"]) {
        expect(chave in r).toBe(false);
      }
    }
    expect("filtro_ids" in pub.resumo.configuracao).toBe(false);
    expect(pub.resumo.configuracao.modos_busca).toEqual(["local"]);
    expect(pub.fonte).toBe("arquivo");
  });

  it("não vaza o texto reservado em nenhum lugar do JSON", () => {
    const soReservada = { ...bruto, resultados: [bruto.resultados[1]] };
    const json = JSON.stringify(paraAvaliacaoPublica(soReservada, "banco"));
    expect(json).not.toContain("Qual o prazo de resgate?");
    expect(json).not.toContain("30 dias corridos.");
    expect(json).not.toContain("tudo certo");
  });
});
