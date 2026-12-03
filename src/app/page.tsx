import { hojeEmFusoPadrao } from "@/lib/contratos";
import { obterManifesto, obterPaginaFonte, obterUltimaAvaliacaoPublica } from "@/lib/paginas/dados";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import { Capa } from "@/components/landing/Capa";
import { ChamadaFinal } from "@/components/landing/ChamadaFinal";
import { PorDentro, TRECHO_7_2 } from "@/components/landing/PorDentro";
import estilos from "./page.module.css";

export const revalidate = 300;

/** Marca a abertura cinematográfica antes da pintura (1ª visita da sessão, sem movimento reduzido). */
const SCRIPT =
  'try{if(!sessionStorage.getItem("lina:abertura-vista")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.abertura="tocar"}}catch(e){}';

export default async function Inicio() {
  const hoje = hojeEmFusoPadrao();
  const avaliacao = await obterUltimaAvaliacaoPublica();
  const regulamento = obterManifesto().documentos.filter((d) => d.familia === "regulamento");
  const fonte = await obterPaginaFonte("regulamento-v2", { item: "7.2", trecho: TRECHO_7_2, data: hoje });

  const citacoes = avaliacao?.resumo.citacoes;
  const prova = citacoes && citacoes.total > 0 ? { acertos: citacoes.acertos, total: citacoes.total } : null;

  return (
    <TransicaoPagina>
      <main id="conteudo" data-capitulo="capa" tabIndex={-1} className={estilos.principal}>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
        <div className={estilos.capa}>
          <Capa hoje={hoje} prova={prova} />
        </div>
        <div className={`envelope ${estilos.secao}`}>
          <PorDentro avaliacao={avaliacao} regulamento={regulamento} fonte={fonte} />
        </div>
        <div className={`envelope ${estilos.secaoFinal}`}>
          <ChamadaFinal />
        </div>
      </main>
    </TransicaoPagina>
  );
}
