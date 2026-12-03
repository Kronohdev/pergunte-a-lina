import { Bloco } from "@/components/ui/Bloco";
import { Botao } from "@/components/ui/Botao";
import { formatarDuracao } from "./calculos";
import estilos from "./Avaliacao.module.css";

export const AVISO_RODADA_DESLIGADA = "Pelo painel, a rodada está desligada nesta demonstração. Use o script.";

/** Botão desabilitado + aviso (reaproveitado no estado sem avaliação). */
export function BotaoRodarDesabilitado({
  idAviso,
  textoAviso = AVISO_RODADA_DESLIGADA,
}: {
  idAviso: string;
  textoAviso?: string;
}) {
  return (
    <div className={estilos.rodarAcao}>
      <Botao variante="coral" icone="play" disabled aria-describedby={idAviso}>
        Rodar agora
      </Botao>
      <p id={idAviso} className={estilos.aviso}>
        {textoAviso}
      </p>
    </div>
  );
}

export function RodarDeNovo({
  totalPerguntas,
  duracaoMs,
  indice = 0,
}: {
  totalPerguntas: number;
  duracaoMs: number;
  indice?: number;
}) {
  return (
    <Bloco cor="creme" tamanho="faixa" as="section" aria-labelledby="titulo-rodar" entrar indice={indice}>
      <h2 id="titulo-rodar" className="display display-3">
        Confira você mesmo
      </h2>
      <p className={`mono ${estilos.metaLista}`}>
        npm run eval · {totalPerguntas} perguntas · {formatarDuracao(duracaoMs)}
      </p>
      <BotaoRodarDesabilitado idAviso="aviso-rodada" />
    </Bloco>
  );
}
