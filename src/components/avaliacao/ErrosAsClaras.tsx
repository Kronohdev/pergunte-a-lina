import Link from "next/link";
import { Bloco } from "@/components/ui/Bloco";
import { Icone } from "@/components/ui/Icone";
import { rotaFonte } from "@/lib/ui/navegacao";
import { ROTULOS_CATEGORIA, type PerguntaAvaliacaoPublica } from "@/lib/contratos";
import { documentoDaFonteEsperada } from "./calculos";
import estilos from "./Avaliacao.module.css";

export function ErrosAsClaras({ resultados, indice = 0 }: { resultados: PerguntaAvaliacaoPublica[]; indice?: number }) {
  const erros = resultados.filter((p) => !p.acertou);
  if (erros.length === 0) {
    return (
      <p className={estilos.semErros}>
        <Icone nome="check" tamanho={20} /> Nenhum erro nesta rodada.
      </p>
    );
  }
  return (
    <Bloco cor="papel" tamanho="xg" as="section" aria-labelledby="titulo-erros" entrar indice={indice}>
      <h2 id="titulo-erros" className="display display-3">
        Os erros, às claras
      </h2>
      <ul className={estilos.erros}>
        {erros.map((p) => {
          const doc = documentoDaFonteEsperada(p.fonte_esperada);
          return (
            <li key={p.id} className={estilos.erro}>
              <div className={estilos.erroTopo}>
                <span className={`mono ${estilos.etiquetaId}`}>{p.id}</span>
                <span className={estilos.erroCategoria}>{ROTULOS_CATEGORIA[p.categoria]}</span>
              </div>
              <p className={estilos.erroTexto}>{p.justificativa ?? "Detalhes reservados."}</p>
              {doc ? (
                <Link
                  className={estilos.linkFonte}
                  href={rotaFonte({ documentoId: doc.documentoId, item: doc.item })}
                  transitionTypes={["nav-frente"]}
                >
                  Ver a fonte <Icone nome="seta" tamanho={18} />
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Bloco>
  );
}
