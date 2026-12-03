import type { ReactNode, Ref } from "react";
import type { FaixaTexto } from "@/lib/contratos";
import { MarcaTexto } from "./MarcaTexto";
import estilos from "./Folha.module.css";

export interface LinhaFolha {
  numero: string;
  titulo?: string;
  texto?: string;
  faixas?: FaixaTexto[];
  /** Nº de linhas-esqueleto no lugar do texto. */
  esqueleto?: number;
  alvo?: boolean;
}

export interface FolhaProps {
  itens: LinhaFolha[];
  cabecalho?: string;
  refAlvo?: Ref<HTMLDivElement>;
  animarMarca?: boolean;
  atrasoMarca?: number;
  className?: string;
}

const LARGURAS_ESQUELETO = ["92%", "78%", "85%"] as const;

function segmentos(texto: string, faixas: FaixaTexto[] | undefined, animar: boolean, atraso: number): ReactNode[] {
  if (!faixas || faixas.length === 0) return [texto];
  const validas = faixas
    .map((f) => ({ inicio: Math.max(0, f.inicio), fim: Math.min(texto.length, f.fim) }))
    .filter((f) => f.fim > f.inicio)
    .sort((a, b) => a.inicio - b.inicio);
  const saida: ReactNode[] = [];
  let cursor = 0;
  validas.forEach((f, i) => {
    const inicio = Math.max(f.inicio, cursor);
    if (f.fim <= inicio) return;
    if (inicio > cursor) saida.push(texto.slice(cursor, inicio));
    saida.push(
      <MarcaTexto key={i} animar={animar} atraso={atraso}>
        {texto.slice(inicio, f.fim)}
      </MarcaTexto>,
    );
    cursor = f.fim;
  });
  if (cursor < texto.length) saida.push(texto.slice(cursor));
  return saida;
}

/** Mini documento em papel, com linha-esqueleto e item-alvo grifado. */
export function Folha({ itens, cabecalho, refAlvo, animarMarca = false, atrasoMarca = 0, className }: FolhaProps) {
  return (
    <div className={["papel", estilos.folha, className].filter(Boolean).join(" ")}>
      {cabecalho ? <p className={["sobrelinha", estilos.cabecalho].join(" ")}>{cabecalho}</p> : null}
      {itens.map((item) => (
        <div
          key={item.numero}
          ref={item.alvo ? refAlvo : undefined}
          className={[estilos.linha, item.alvo ? estilos.alvo : ""].filter(Boolean).join(" ")}
        >
          <span className={[estilos.numero, item.alvo ? estilos.numeroAlvo : ""].filter(Boolean).join(" ")}>{item.numero}</span>
          <div className={estilos.corpo}>
            {item.titulo ? <p className={estilos.titulo}>{item.titulo}</p> : null}
            {item.esqueleto ? (
              <div className={estilos.esqueleto} aria-hidden="true">
                {Array.from({ length: item.esqueleto }, (_, i) => (
                  <span key={i} className={estilos.barra} style={{ width: LARGURAS_ESQUELETO[i % LARGURAS_ESQUELETO.length] }} />
                ))}
              </div>
            ) : item.texto ? (
              <p className={estilos.texto}>{segmentos(item.texto, item.faixas, animarMarca, atrasoMarca)}</p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
