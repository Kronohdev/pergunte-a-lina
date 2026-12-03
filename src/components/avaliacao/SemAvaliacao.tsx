import { Lina } from "@/components/lina/Lina";
import { Bloco } from "@/components/ui/Bloco";
import { BotaoRodarDesabilitado } from "./RodarDeNovo";
import estilos from "./Avaliacao.module.css";

export function SemAvaliacao() {
  return (
    <Bloco cor="papel" as="section" aria-labelledby="titulo-sem-avaliacao" className={estilos.semAvaliacao}>
      <div className={estilos.semCentro}>
        <div className={estilos.linaVazio}>
          <Lina pose="explicando" altura={220} animacao="respirar" decorativa={false} />
        </div>
        <h1 id="titulo-sem-avaliacao" className="display display-2 display--menta">
          Ainda não há <em>uma rodada salva.</em>
        </h1>
        <BotaoRodarDesabilitado idAviso="aviso-rodada-vazio" />
      </div>
    </Bloco>
  );
}
