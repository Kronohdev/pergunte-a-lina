import type { Metadata } from "next";
import { PortaAssessor } from "@/components/assessor/PortaAssessor";
import { SubBarraAssessor } from "@/components/assessor/SubBarraAssessor";
import { SEGURANCA_DEMO } from "@/components/assessor/dadosDemo";
import { modoDemoAtivo } from "@/components/assessor/modoDemo";
import estilosAssessor from "@/components/assessor/Assessor.module.css";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import { AlertaLegivel } from "@/components/seguranca/AlertaLegivel";
import { AntesDepois } from "@/components/seguranca/AntesDepois";
import { CabecalhoSeguranca } from "@/components/seguranca/CabecalhoSeguranca";
import { KpiConsole } from "@/components/seguranca/KpiConsole";
import { RegistroSeguranca } from "@/components/seguranca/RegistroSeguranca";
import estilos from "@/components/seguranca/Seguranca.module.css";

export const metadata: Metadata = { title: "Segurança" };

type ParametrosBusca = Record<string, string | string[] | undefined>;

export default async function PaginaSeguranca({ searchParams }: { searchParams: Promise<ParametrosBusca> }) {
  const sp = await searchParams;

  if (!modoDemoAtivo(sp)) {
    return (
      <TransicaoPagina>
        <main id="conteudo" data-capitulo="lilas" tabIndex={-1} className={`envelope ${estilosAssessor.pagina}`}>
          <PortaAssessor />
        </main>
      </TransicaoPagina>
    );
  }

  const { kpis, porHora, alerta, antesDepois, registro } = SEGURANCA_DEMO;

  return (
    <TransicaoPagina>
      <main id="conteudo" data-capitulo="noite" tabIndex={-1} className={`envelope ${estilos.pagina}`}>
        <SubBarraAssessor ativa="seguranca" />
        <CabecalhoSeguranca incidentesAbertos={1} />

        <div className="bento">
          <KpiConsole
            rotulo="Requisições em 24 h"
            valor={kpis.requisicoes}
            porHora={porHora.requisicoes}
            cor="var(--manteiga)"
          />
          <KpiConsole
            rotulo="Barradas pelo limite"
            valor={kpis.barradas}
            porHora={porHora.barradas}
            cor="var(--manteiga)"
          />
          <KpiConsole
            rotulo="Tentativas de injeção"
            valor={kpis.injecoes}
            porHora={porHora.injecoes}
            cor="var(--framboesa-hi)"
          />
          <KpiConsole
            rotulo="Varreduras"
            valor={kpis.varreduras}
            porHora={porHora.varreduras}
            cor="var(--framboesa-hi)"
          />
        </div>

        <div className={estilos.colunas}>
          <div className={estilos.colAlerta}>
            <AlertaLegivel alerta={alerta} />
          </div>
          <div className={estilos.colLateral}>
            <AntesDepois antes={antesDepois.antes} depois={antesDepois.depois} />
            <RegistroSeguranca linhas={registro} />
          </div>
        </div>
      </main>
    </TransicaoPagina>
  );
}
