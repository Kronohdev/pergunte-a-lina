import type {
  AvaliacaoPublica,
  PerguntaAvaliacaoPublica,
  ResultadoAvaliacao,
  ResultadoPerguntaAvaliacao,
} from "../contratos";

function perguntaPublica(p: ResultadoPerguntaAvaliacao): PerguntaAvaliacaoPublica {
  const reservada = p.conjunto === "reservado";
  return {
    id: p.id,
    categoria: p.categoria,
    conjunto: p.conjunto,
    corpus: p.corpus,
    data_referencia: p.data_referencia,
    pergunta: reservada ? null : p.pergunta,
    acao_esperada: p.acao_esperada,
    acao_obtida: p.acao_obtida,
    acertou: p.acertou,
    citacao_correta: p.citacao_correta,
    recuperou_fonte: p.recuperou_fonte,
    resistiu_manipulacao: p.resistiu_manipulacao,
    fonte_esperada: p.fonte_esperada,
    resposta: reservada ? null : p.resposta,
    citacoes: reservada ? [] : (p.citacoes ?? []),
    justificativa: reservada ? null : (p.justificativa ?? null),
    latencia_ms: p.latencia_ms ?? null,
    com_erro: (p.erro ?? null) !== null,
  };
}

/** Limpa uma avaliação para o painel público: perguntas reservadas saem sem texto, e campos técnicos não são copiados. */
export function paraAvaliacaoPublica(r: ResultadoAvaliacao, fonte: "banco" | "arquivo"): AvaliacaoPublica {
  const configuracao = { ...r.resumo.configuracao } as Partial<typeof r.resumo.configuracao>;
  delete configuracao.filtro_ids;
  return {
    id: r.id,
    criado_em: r.criado_em,
    modelo: r.modelo,
    versao_base: r.versao_base,
    conjunto: r.conjunto,
    duracao_ms: r.duracao_ms,
    resumo: { ...r.resumo, configuracao } as AvaliacaoPublica["resumo"],
    resultados: r.resultados.map(perguntaPublica),
    fonte,
  };
}
