"use client";

import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import type { EstiloReescrita, RespostaLina, TrocaConversa } from "@/lib/contratos";
import { reescrever } from "./api";
import { Feedback } from "./Feedback";
import { IconeOpcao, type NomeIconeOpcao } from "./IconesOpcoes";
import { PainelComparar } from "./PainelComparar";
import { PainelComprovante } from "./PainelComprovante";
import { useFala, useSuporteFala } from "./voz";
import estilos from "./Opcoes.module.css";

interface Props {
  troca: TrocaConversa;
  resposta: RespostaLina;
  /** Texto que está na tela (original ou reescrito). */
  texto: string;
  /** Troca o texto do cartão; null volta ao original. */
  onTexto: (texto: string | null) => void;
}

type Painel = "comparar" | "comprovante" | null;

function Botao({
  icone,
  rotulo,
  onClick,
  ativo,
  ocupado,
  extra,
}: {
  icone: NomeIconeOpcao;
  rotulo: string;
  onClick: () => void;
  ativo?: boolean;
  ocupado?: boolean;
  extra?: boolean;
}) {
  return (
    <button
      type="button"
      className={[estilos.botao, ativo ? estilos.ativo : "", extra ? estilos.extra : ""].filter(Boolean).join(" ")}
      onClick={onClick}
      aria-pressed={ativo === undefined ? undefined : ativo}
      aria-busy={ocupado || undefined}
      disabled={ocupado}
    >
      {ocupado ? <span className={estilos.girando} aria-hidden="true" /> : <IconeOpcao nome={icone} />}
      <span>{rotulo}</span>
    </button>
  );
}

/** Barra discreta de ações logo abaixo do cartão da resposta. */
export function BarraOpcoes({ troca, resposta: r, texto, onTexto }: Props) {
  const cache = useRef<Partial<Record<EstiloReescrita, string>>>({});
  const [estilo, setEstilo] = useState<EstiloReescrita | null>(null);
  const [carregando, setCarregando] = useState<EstiloReescrita | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [painel, setPainel] = useState<Painel>(null);
  const [mais, setMais] = useState(false);
  const suportaFala = useSuporteFala();
  const fala = useFala(texto);

  const comFonte = r.acao === "responder" && r.citacoes.length > 0;

  async function mudar(novo: EstiloReescrita) {
    if (carregando) return;
    setErro(null);
    if (estilo === novo) return;
    const pronto = cache.current[novo];
    if (pronto) {
      setEstilo(novo);
      onTexto(pronto);
      return;
    }
    setCarregando(novo);
    try {
      const res = await reescrever({
        pergunta: troca.pergunta,
        data: r.data_referencia,
        texto: r.texto,
        citacoes: r.citacoes,
        estilo: novo,
      });
      if (typeof res.texto !== "string" || res.texto.trim() === "") throw new Error("vazio");
      cache.current[novo] = res.texto;
      setEstilo(novo);
      onTexto(res.texto);
    } catch {
      setErro("Não consegui reescrever agora. O texto original continua valendo.");
    } finally {
      setCarregando(null);
    }
  }

  function original() {
    setErro(null);
    setEstilo(null);
    onTexto(null);
  }

  function alternar(p: Exclude<Painel, null>) {
    setPainel((atual) => (atual === p ? null : p));
  }

  return (
    <div className={estilos.zona}>
      <div className={estilos.barra} role="group" aria-label="Opções da resposta">
        {comFonte ? (
          <>
            <Botao
              icone="simples"
              rotulo="Mais simples"
              ativo={estilo === "simples"}
              ocupado={carregando === "simples"}
              onClick={() => void mudar("simples")}
            />
            <Botao
              icone="detalhado"
              rotulo="Mais detalhado"
              ativo={estilo === "detalhado"}
              ocupado={carregando === "detalhado"}
              onClick={() => void mudar("detalhado")}
            />
            {estilo ? <Botao icone="voltar" rotulo="Voltar ao original" onClick={original} /> : null}
          </>
        ) : null}
        {suportaFala ? (
          <Botao
            icone={fala.falando ? "parar" : "ouvir"}
            rotulo={fala.falando ? "Parar" : "Ouvir"}
            ativo={fala.falando}
            onClick={fala.falando ? fala.parar : fala.falar}
          />
        ) : null}

        <button
          type="button"
          className={[estilos.botao, estilos.maisBotao].join(" ")}
          aria-expanded={mais}
          aria-label="Mais opções"
          onClick={() => setMais((m) => !m)}
        >
          <IconeOpcao nome="mais" />
          <span>Mais</span>
        </button>

        {comFonte ? (
          <span className={[estilos.extraGrupo, mais ? estilos.extraAberto : ""].join(" ")}>
            <Botao icone="calendario" rotulo="Outra data" ativo={painel === "comparar"} onClick={() => alternar("comparar")} />
            <Botao icone="recibo" rotulo="Comprovante" ativo={painel === "comprovante"} onClick={() => alternar("comprovante")} />
          </span>
        ) : (
          <span className={[estilos.extraGrupo, mais ? estilos.extraAberto : ""].join(" ")}>
            <Botao icone="recibo" rotulo="Comprovante" ativo={painel === "comprovante"} onClick={() => alternar("comprovante")} />
          </span>
        )}

        {r.pergunta_id ? <Feedback perguntaId={r.pergunta_id} /> : null}
      </div>

      {erro ? (
        <p className={estilos.erro} role="alert">
          {erro}
        </p>
      ) : null}

      <AnimatePresence initial={false}>
        {painel === "comparar" && comFonte ? (
          <PainelComparar key="comparar" citacoes={r.citacoes} data={r.data_referencia} onFechar={() => setPainel(null)} />
        ) : null}
        {painel === "comprovante" ? (
          <PainelComprovante key="comprovante" troca={troca} resposta={r} texto={texto} onFechar={() => setPainel(null)} />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
