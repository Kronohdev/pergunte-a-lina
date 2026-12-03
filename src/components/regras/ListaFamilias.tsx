import Link from "next/link";
import type { RefObject } from "react";
import { formatarDataBR, situacaoNaData, type DataISO, type SituacaoVersao } from "@/lib/contratos";
import type { FamiliaRegras } from "./tipos";
import estilos from "./ListaFamilias.module.css";

const TEXTO_SITUACAO: Record<SituacaoVersao, string> = {
  vigente: "vigente nesta data",
  antiga: "já substituída",
  futura: "ainda não vale",
};

const CLASSE: Record<SituacaoVersao, string> = {
  vigente: `peca cor-manteiga ${estilos.vigente}`,
  antiga: estilos.antiga,
  futura: estilos.futura,
};

/** Base (< 1024 px): um papel por família, com as versões empilhadas em ordem cronológica. */
export function ListaFamilias({
  familias,
  data,
  familiaDestacada,
  destaqueRef,
}: {
  familias: FamiliaRegras[];
  data: DataISO;
  familiaDestacada: string | null;
  destaqueRef: RefObject<HTMLElement | null>;
}) {
  return (
    <ul className={estilos.lista} aria-label="Documentos e suas versões">
      {familias.map((f) => {
        const destaque = f.familia === familiaDestacada;
        return (
          <li
            key={f.familia}
            ref={destaque ? (destaqueRef as RefObject<HTMLLIElement | null>) : undefined}
            className={`papel ${estilos.familia} ${destaque ? estilos.destaque : ""}`}
          >
            <h3 className={estilos.nome}>{f.rotulo}</h3>
            <ol className={estilos.versoes}>
              {f.versoes.map((v) => {
                const situacao = situacaoNaData(v, data);
                const periodo = v.vigencia_fim
                  ? `${formatarDataBR(v.vigencia_inicio)} – ${formatarDataBR(v.vigencia_fim)}`
                  : `desde ${formatarDataBR(v.vigencia_inicio)}`;
                return (
                  <li key={v.id}>
                    <Link
                      href={`/fonte/${encodeURIComponent(v.id)}?data=${data}`}
                      transitionTypes={["nav-frente"]}
                      className={`${estilos.pilula} ${CLASSE[situacao]}`}
                    >
                      <span className={`mono ${estilos.periodo}`}>
                        v{v.versao} · {periodo}
                      </span>
                      <span className={estilos.situacao}>{TEXTO_SITUACAO[situacao]}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}
