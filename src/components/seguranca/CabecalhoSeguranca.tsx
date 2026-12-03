import { LinaMedalhao } from "@/components/lina/LinaMedalhao";
import estilos from "./Seguranca.module.css";

export function CabecalhoSeguranca({ incidentesAbertos }: { incidentesAbertos: number }) {
  const temIncidente = incidentesAbertos > 0;
  return (
    <header className={estilos.cabecalho}>
      <div className={estilos.cabecalhoTexto}>
        <h1 className={`display display-2 display--manteiga ${estilos.titulo}`}>
          Segurança. <em>Tudo registrado.</em>
        </h1>
        <div className={estilos.situacao}>
          <span className={temIncidente ? estilos.pilulaIncidente : estilos.pilulaOk}>
            {temIncidente
              ? `${incidentesAbertos} ${incidentesAbertos === 1 ? "incidente aberto" : "incidentes abertos"}`
              : "Sem incidentes abertos"}
          </span>
          <span className={`mono ${estilos.etiquetaDemo}`}>dados de demonstração</span>
        </div>
      </div>
      <div className={estilos.medalhao}>
        <LinaMedalhao pose={temIncidente ? "alerta" : "bracos-cruzados"} tamanho={200} />
      </div>
    </header>
  );
}
