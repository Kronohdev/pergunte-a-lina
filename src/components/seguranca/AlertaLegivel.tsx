import type { SegurancaDemo } from "@/components/assessor/dadosDemo";
import estilos from "./Seguranca.module.css";

const CLASSE_GRAVIDADE = {
  Alta: estilos.gravAlta,
  Média: estilos.gravMedia,
  Baixa: estilos.gravBaixa,
} as const;

export function AlertaLegivel({ alerta }: { alerta: SegurancaDemo["alerta"] }) {
  return (
    <article className={`papel ${estilos.alerta}`} aria-labelledby="titulo-alerta">
      <div className={estilos.alertaTopo}>
        <p className={`sobrelinha ${estilos.alertaSobrelinha}`}>Alerta · {alerta.quando}</p>
        <span className={`${estilos.gravidade} ${CLASSE_GRAVIDADE[alerta.gravidade]}`}>
          Gravidade {alerta.gravidade.toLowerCase()}
        </span>
      </div>
      <h2 id="titulo-alerta" className={estilos.alertaTitulo}>
        {alerta.titulo}
      </h2>
      <section className={estilos.alertaSecao}>
        <h3>O que aconteceu</h3>
        <p>{alerta.aconteceu}</p>
      </section>
      <section className={estilos.alertaSecao}>
        <h3>O que já foi feito</h3>
        <p>{alerta.feito}</p>
      </section>
      <section className={estilos.alertaSecao}>
        <h3>O que a equipe pode fazer</h3>
        <p>{alerta.equipe}</p>
      </section>
      <p className={`mono ${estilos.alertaNota}`}>
        Exemplo de alerta
      </p>
    </article>
  );
}
