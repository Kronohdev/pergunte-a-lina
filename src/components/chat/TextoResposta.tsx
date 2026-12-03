import { Fragment, type ReactNode } from "react";
import estilos from "./TextoResposta.module.css";

/** Só **negrito**; nunca HTML. */
function comNegrito(linha: string): ReactNode[] {
  return linha.split(/\*\*(.+?)\*\*/g).map((parte, i) => (i % 2 === 1 ? <b key={i}>{parte}</b> : <Fragment key={i}>{parte}</Fragment>));
}

export function TextoResposta({ texto }: { texto: string }) {
  const paragrafos = texto.trim().split(/\n\s*\n/);
  return (
    <div className={estilos.texto}>
      {paragrafos.map((p, i) => {
        const linhas = p.split("\n");
        return (
          <p key={i}>
            {linhas.map((l, j) => (
              <Fragment key={j}>
                {j > 0 ? <br /> : null}
                {comNegrito(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
