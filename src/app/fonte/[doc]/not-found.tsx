import { Lina } from "@/components/lina/Lina";
import { Botao } from "@/components/ui/Botao";
import estilos from "./not-found.module.css";

export default function DocumentoNaoEncontrado() {
  return (
    <main id="conteudo" data-capitulo="manteiga" tabIndex={-1} className={`envelope ${estilos.pagina}`}>
      <span className={estilos.linaCelular}>
        <Lina pose="alerta" altura={170} animacao="nenhuma" />
      </span>
      <span className={estilos.linaGrande}>
        <Lina pose="alerta" altura={220} animacao="nenhuma" />
      </span>
      <h1 className={`display display-2 ${estilos.titulo}`}>
        Esse documento <em>não existe nesta base.</em>
      </h1>
      <div className={estilos.botoes}>
        <Botao href="/perguntar" icone="balao" transitionTypes={["nav-lado"]}>
          Perguntar à Lina
        </Botao>
        <Botao href="/regras" variante="creme" icone="linha-tempo" transitionTypes={["nav-lado"]}>
          Ver a linha do tempo
        </Botao>
      </div>
    </main>
  );
}
