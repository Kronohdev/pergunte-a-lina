import { Botao } from "@/components/ui/Botao";
import { Bloco } from "@/components/ui/Bloco";
import { Lina } from "@/components/lina/Lina";
import estilos from "./ChamadaFinal.module.css";

export function ChamadaFinal() {
  return (
    <section aria-labelledby="titulo-chamada">
      <Bloco cor="petroleo" tamanho="faixa" as="div" className={estilos.chamada}>
        <div className={estilos.conteudo}>
          <h2 id="titulo-chamada" className="display display-1 display--manteiga">
            Pergunte <em>agora.</em>
          </h2>
          <p className={estilos.frase}>Sem cadastro, sem login, sem instalar nada.</p>
          <Botao href="/perguntar" tamanho="g" variante="coral" icone="balao" transitionTypes={["nav-frente"]} className={estilos.botao}>
            Fazer minha primeira pergunta
          </Botao>
        </div>
        <div className={estilos.lina} aria-hidden="true">
          <div className={estilos.linaEscala}>
            <Lina pose="explicando" altura={330} animacao="nenhuma" />
          </div>
        </div>
      </Bloco>
    </section>
  );
}
