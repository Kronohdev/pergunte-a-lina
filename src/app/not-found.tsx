import { Lina } from "@/components/lina/Lina";
import { Botao } from "@/components/ui/Botao";
import estilos from "./sistema.module.css";

export default function NaoEncontrada() {
  return (
    <main id="conteudo" data-capitulo="manteiga" tabIndex={-1} className={`envelope ${estilos.pagina}`}>
      <span className={estilos.linaCelular}>
        <Lina pose="alerta" altura={170} animacao="nenhuma" />
      </span>
      <span className={estilos.linaGrande}>
        <Lina pose="alerta" altura={220} animacao="nenhuma" />
      </span>
      <h1 className={`display display-2 ${estilos.titulo}`}>
        Essa página <em>não existe.</em>
      </h1>
      <Botao href="/" icone="seta-esquerda" transitionTypes={["nav-volta"]}>
        Voltar para o início
      </Botao>
    </main>
  );
}
