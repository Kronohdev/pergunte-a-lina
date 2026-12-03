import { Lina } from "@/components/lina/Lina";
import estilos from "./CabecalhoRegras.module.css";

export function CabecalhoRegras() {
  return (
    <header className={`envelope ${estilos.cabecalho}`}>
      <div className={estilos.textos}>
        <h1 className={`display display-1 display--petroleo ${estilos.titulo}`}>
          As regras mudam. <em>A Lina acompanha.</em>
        </h1>
        <p className={`lide ${estilos.lide}`}>
          Escolha um dia e veja a versão que valia.
        </p>
      </div>
      <span className={estilos.linaBase}>
        <Lina pose="comparando" altura={150} animacao="respirar" />
      </span>
      <span className={estilos.linaGrande}>
        <Lina pose="comparando" altura={220} animacao="respirar" />
      </span>
    </header>
  );
}
