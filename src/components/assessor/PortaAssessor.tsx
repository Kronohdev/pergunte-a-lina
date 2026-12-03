import { Lina } from "@/components/lina/Lina";
import { Botao } from "@/components/ui/Botao";
import { ROTA_FILA_DEMO } from "./rotas";
import estilos from "./Assessor.module.css";

export function PortaAssessor() {
  return (
    <section className={`papel ${estilos.porta}`} aria-labelledby="titulo-porta">
      <div className={estilos.portaLina}>
        <Lina pose="prancheta" altura={220} animacao="respirar" />
      </div>
      <h1 id="titulo-porta" className="display display-2 display--lilas">
        Modo assessor, <em>em demonstração.</em>
      </h1>
      <p className={estilos.portaTexto}>
        Sem senha. Dados fictícios.
      </p>
      <Botao href={ROTA_FILA_DEMO} variante="coral" tamanho="g" icone="seta" iconeDepois transitionTypes={["nav-frente"]}>
        Entrar como assessor (demo)
      </Botao>
    </section>
  );
}
