import type { Metadata } from "next";
import { PainelFila } from "@/components/assessor/FilaDemo";
import { PortaAssessor } from "@/components/assessor/PortaAssessor";
import { SubBarraAssessor } from "@/components/assessor/SubBarraAssessor";
import { modoDemoAtivo } from "@/components/assessor/modoDemo";
import estilos from "@/components/assessor/Assessor.module.css";
import { Lina } from "@/components/lina/Lina";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Assessor" };

type ParametrosBusca = Record<string, string | string[] | undefined>;

export default async function PaginaAssessor({ searchParams }: { searchParams: Promise<ParametrosBusca> }) {
  const sp = await searchParams;

  if (!modoDemoAtivo(sp)) {
    return (
      <TransicaoPagina>
        <main id="conteudo" data-capitulo="lilas" tabIndex={-1} className={`envelope ${estilos.pagina}`}>
          <PortaAssessor />
        </main>
      </TransicaoPagina>
    );
  }

  const itemParam = typeof sp.item === "string" ? sp.item : null;
  const item = itemParam && REGEX_UUID.test(itemParam) ? itemParam.toLowerCase() : null;
  const escondeNaBase = item ? estilos.semBaseComItem : "";

  return (
    <TransicaoPagina>
      <main id="conteudo" data-capitulo="lilas" tabIndex={-1} className={`envelope ${estilos.pagina}`}>
        <SubBarraAssessor ativa="fila" />

        <header className={`${estilos.cabecalho} ${escondeNaBase}`}>
          <div className={estilos.cabecalhoTexto}>
            <h1 className="display display-2 display--lilas">
              Fila humana. <em>Você ensina.</em>
            </h1>
            <span className={`mono ${estilos.etiquetaDemo}`}>demonstração · dados fictícios</span>
          </div>
          <div className={estilos.linaPainel}>
            <Lina pose="prancheta" altura={160} animacao="respirar" />
          </div>
        </header>

        <PainelFila key={item ?? "lista"} itemInicial={item} />
      </main>
    </TransicaoPagina>
  );
}
