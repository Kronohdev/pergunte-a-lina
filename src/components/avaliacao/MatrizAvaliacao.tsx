import { Bloco } from "@/components/ui/Bloco";
import { MatrizBolinhas } from "@/components/ui/MatrizBolinhas";
import type { PerguntaAvaliacaoPublica } from "@/lib/contratos";
import { linhasMatriz, resumoMatriz } from "./calculos";
import estilos from "./Avaliacao.module.css";

export function MatrizAvaliacao({ resultados, indice = 0 }: { resultados: PerguntaAvaliacaoPublica[]; indice?: number }) {
  return (
    <Bloco cor="papel" tamanho="faixa" as="section" aria-labelledby="titulo-matriz" entrar indice={indice}>
      <h2 id="titulo-matriz" className={`display display-3 ${estilos.tituloBloco}`}>
        Acertos por categoria
      </h2>
      <MatrizBolinhas linhas={linhasMatriz(resultados)} resumo={resumoMatriz(resultados)} />
    </Bloco>
  );
}
