"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { Icone } from "@/components/ui/Icone";
import { rotaFonte } from "@/lib/ui/navegacao";
import {
  CATEGORIAS_PERGUNTA,
  ROTULOS_ACAO,
  ROTULOS_CATEGORIA,
  nomeCurtoDocumento,
  type CategoriaPergunta,
  type PerguntaAvaliacaoPublica,
} from "@/lib/contratos";
import { formatarLatencia } from "./calculos";
import estilos from "./ListaPerguntas.module.css";

type FiltroResultado = "todas" | "acertos" | "erros";

const OPCOES_RESULTADO: { id: FiltroResultado; rotulo: string }[] = [
  { id: "todas", rotulo: "Todas" },
  { id: "acertos", rotulo: "Acertos" },
  { id: "erros", rotulo: "Erros" },
];

function Linha({ p, aberta, aoAlternar }: { p: PerguntaAvaliacaoPublica; aberta: boolean; aoAlternar: () => void }) {
  const idPainel = useId();
  const acertou = p.acertou;
  return (
    <li className={estilos.item}>
      <button type="button" className={estilos.cabecaLinha} aria-expanded={aberta} aria-controls={idPainel} onClick={aoAlternar}>
        <span className={`mono ${estilos.id}`}>{p.id}</span>
        <span className={estilos.categoria}>{ROTULOS_CATEGORIA[p.categoria]}</span>
        <span className={acertou ? estilos.resultadoOk : estilos.resultadoErro}>
          <Icone nome={acertou ? "check" : "x"} tamanho={18} />
          {acertou ? "acertou" : "errou"}
        </span>
        <span className={estilos.esperado}>
          {ROTULOS_ACAO[p.acao_esperada]} <span aria-hidden="true">→</span>
          <span className="visualmente-oculto"> obtido: </span> {p.acao_obtida ? ROTULOS_ACAO[p.acao_obtida] : "sem resposta"}
        </span>
        <Icone nome="seta-baixo" tamanho={20} className={aberta ? estilos.setaAberta : estilos.seta} />
      </button>
      {aberta ? (
        <div id={idPainel} className={estilos.painel}>
          <div className={estilos.campo}>
            <p className={estilos.campoRotulo}>Pergunta</p>
            <p>{p.pergunta ?? "Pergunta reservada."}</p>
          </div>
          <div className={estilos.campo}>
            <p className={estilos.campoRotulo}>Resposta da Lina</p>
            <p className={estilos.resposta}>{p.resposta ?? "—"}</p>
          </div>
          {p.citacoes.length > 0 ? (
            <div className={estilos.campo}>
              <p className={estilos.campoRotulo}>Citações</p>
              <ul className={estilos.citacoes}>
                {p.citacoes.map((c, i) => (
                  <li key={`${c.documento_id}-${c.numero_item}-${i}`} className={`peca cor-manteiga ${estilos.placa}`}>
                    <p className={estilos.placaTitulo}>
                      {nomeCurtoDocumento(c)} v{c.versao} · item {c.numero_item}
                    </p>
                    <p className={estilos.placaTrecho}>“{c.trecho}”</p>
                    <Link
                      className={estilos.placaLink}
                      href={rotaFonte({ documentoId: c.documento_id, item: c.numero_item, trecho: c.trecho })}
                      transitionTypes={["nav-frente"]}
                    >
                      Abrir no documento <Icone nome="seta" tamanho={16} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className={`mono ${estilos.latencia}`}>
            latência: {p.latencia_ms === null ? "—" : formatarLatencia(p.latencia_ms)}
          </p>
        </div>
      ) : null}
    </li>
  );
}

export function ListaPerguntas({ resultados }: { resultados: PerguntaAvaliacaoPublica[] }) {
  const idSelect = useId();
  const [categoria, setCategoria] = useState<CategoriaPergunta | "todas">("todas");
  const [resultado, setResultado] = useState<FiltroResultado>("todas");
  const [abertas, setAbertas] = useState<ReadonlySet<string>>(new Set());

  const categoriasPresentes = useMemo(
    () => CATEGORIAS_PERGUNTA.filter((c) => resultados.some((p) => p.categoria === c)),
    [resultados],
  );

  const filtradas = useMemo(
    () =>
      resultados.filter(
        (p) =>
          (categoria === "todas" || p.categoria === categoria) &&
          (resultado === "todas" || (resultado === "acertos" ? p.acertou : !p.acertou)),
      ),
    [resultados, categoria, resultado],
  );

  function alternar(id: string) {
    setAbertas((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  return (
    <section className={`papel ${estilos.secao}`} aria-labelledby="titulo-lista">
      <h2 id="titulo-lista" className="display display-3">
        Pergunta a pergunta
      </h2>

      <div className={estilos.filtros}>
        <div className={estilos.filtroCategoria}>
          <label htmlFor={idSelect} className={estilos.rotuloFiltro}>
            Categoria
          </label>
          <select
            id={idSelect}
            className={estilos.select}
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as CategoriaPergunta | "todas")}
          >
            <option value="todas">Todas</option>
            {categoriasPresentes.map((c) => (
              <option key={c} value={c}>
                {ROTULOS_CATEGORIA[c]}
              </option>
            ))}
          </select>
        </div>
        <div className={estilos.filtroResultado} role="group" aria-label="Resultado">
          {OPCOES_RESULTADO.map((o) => (
            <button
              key={o.id}
              type="button"
              className={estilos.chip}
              aria-pressed={resultado === o.id}
              onClick={() => setResultado(o.id)}
            >
              {o.rotulo}
            </button>
          ))}
        </div>
        <p className={`mono ${estilos.contador}`} role="status">
          {filtradas.length} de {resultados.length}
        </p>
      </div>

      {filtradas.length === 0 ? (
        <p className={estilos.vazio}>Nenhuma pergunta com esses filtros.</p>
      ) : (
        <ul className={estilos.lista}>
          {filtradas.map((p) => (
            <Linha key={p.id} p={p} aberta={abertas.has(p.id)} aoAlternar={() => alternar(p.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}
