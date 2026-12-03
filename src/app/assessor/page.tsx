import type { Metadata } from "next";
import { FilaDemo } from "@/components/assessor/FilaDemo";
import { PortaAssessor } from "@/components/assessor/PortaAssessor";
import { SubBarraAssessor } from "@/components/assessor/SubBarraAssessor";
import { FILA_DEMO, KPIS_FILA_DEMO } from "@/components/assessor/dadosDemo";
import { modoDemoAtivo } from "@/components/assessor/modoDemo";
import estilos from "@/components/assessor/Assessor.module.css";
import { Lina } from "@/components/lina/Lina";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import { Bloco } from "@/components/ui/Bloco";
import { Botao } from "@/components/ui/Botao";
import { NumeroAnimado } from "@/components/ui/NumeroAnimado";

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
  const item = itemParam && FILA_DEMO.some((e) => e.id === itemParam) ? itemParam : null;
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
            <span className={`mono ${estilos.etiquetaDemo}`}>dados de demonstração</span>
          </div>
          <div className={estilos.linaPainel}>
            <Lina pose="prancheta" altura={160} animacao="respirar" />
          </div>
        </header>

        <div className={`bento ${escondeNaBase}`}>
          <Bloco cor="lilas" tamanho="kpi" entrar indice={0}>
            <div className={estilos.kpi}>
              <p className={estilos.kpiRotulo}>Esperando</p>
              <NumeroAnimado
                valor={KPIS_FILA_DEMO.esperando}
                rotuloLeitor={`${KPIS_FILA_DEMO.esperando} perguntas esperando`}
                className={estilos.kpiNumero}
              />
            </div>
          </Bloco>
          <Bloco cor="papel" tamanho="kpi" entrar indice={1}>
            <div className={estilos.kpi}>
              <p className={estilos.kpiRotulo}>Respondidas hoje</p>
              <NumeroAnimado
                valor={KPIS_FILA_DEMO.respondidas_hoje}
                rotuloLeitor={`${KPIS_FILA_DEMO.respondidas_hoje} respondidas hoje`}
                className={estilos.kpiNumero}
              />
            </div>
          </Bloco>
          <Bloco cor="manteiga" tamanho="kpi" entrar indice={2}>
            <div className={estilos.kpi}>
              <p className={estilos.kpiRotulo}>Viraram FAQ</p>
              <NumeroAnimado
                valor={KPIS_FILA_DEMO.viraram_faq}
                rotuloLeitor={`${KPIS_FILA_DEMO.viraram_faq} viraram FAQ`}
                className={estilos.kpiNumero}
              />
            </div>
          </Bloco>
          <Bloco cor="papel" tamanho="kpi" entrar indice={3}>
            <div className={estilos.kpi}>
              <p className={estilos.kpiRotulo}>Tempo médio</p>
              <p className={estilos.kpiMono}>{KPIS_FILA_DEMO.tempo_medio}</p>
            </div>
          </Bloco>
        </div>

        <FilaDemo key={item ?? "lista"} itemInicial={item} />

        <footer className={`${estilos.rodape} ${escondeNaBase}`}>
          <Botao variante="fantasma" disabled>
            Restaurar demo
          </Botao>
        </footer>
      </main>
    </TransicaoPagina>
  );
}
