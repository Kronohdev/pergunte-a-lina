import type { Metadata } from "next";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import { CabecalhoAvaliacao } from "@/components/avaliacao/CabecalhoAvaliacao";
import { ErrosAsClaras } from "@/components/avaliacao/ErrosAsClaras";
import { ListaPerguntas } from "@/components/avaliacao/ListaPerguntas";
import { MatrizAvaliacao } from "@/components/avaliacao/MatrizAvaliacao";
import { ResultadoAneis } from "@/components/avaliacao/ResultadoAneis";
import { RodarDeNovo } from "@/components/avaliacao/RodarDeNovo";
import { SemAvaliacao } from "@/components/avaliacao/SemAvaliacao";
import estilos from "@/components/avaliacao/Avaliacao.module.css";
import { obterUltimaAvaliacaoPublica } from "@/lib/paginas/dados";

export const revalidate = 300;

export const metadata: Metadata = { title: "Avaliação" };

export default async function PaginaAvaliacao() {
  const avaliacao = await obterUltimaAvaliacaoPublica();

  return (
    <TransicaoPagina>
      <main id="conteudo" data-capitulo="menta" tabIndex={-1} className={`envelope ${estilos.pagina}`}>
        {avaliacao === null ? (
          <SemAvaliacao />
        ) : (
          <>
            <CabecalhoAvaliacao avaliacao={avaliacao} />
            <div className="bento">
              <ResultadoAneis resumo={avaliacao.resumo} />
              <MatrizAvaliacao resultados={avaliacao.resultados} />
              <ErrosAsClaras resultados={avaliacao.resultados} />
              <RodarDeNovo totalPerguntas={avaliacao.resumo.total_perguntas} duracaoMs={avaliacao.duracao_ms} indice={1} />
            </div>
            <ListaPerguntas resultados={avaliacao.resultados} />
          </>
        )}
      </main>
    </TransicaoPagina>
  );
}
