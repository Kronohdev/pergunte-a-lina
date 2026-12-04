"use client";

import { useId, useLayoutEffect, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { motion } from "motion/react";
import { LIMITES, MOLAS } from "@/lib/contratos";
import type { TemaDetectado } from "@/components/lina/temaDigitacao";
import { Icone } from "@/components/ui/Icone";
import { ReacaoLina } from "./ReacaoLina";
import { IconeOpcao } from "./opcoes/IconesOpcoes";
import { useDitado, useSuporteDitado } from "./opcoes/voz";
import estilos from "./Compositor.module.css";

export interface CompositorProps {
  valor: string;
  onMudar: (valor: string) => void;
  onEnviar: () => void;
  desabilitado: boolean;
  erroLocal: string | null;
  onFoco: () => void;
  onDesfoco: () => void;
  refCampo: RefObject<HTMLTextAreaElement | null>;
  tema: TemaDetectado | null;
  /** Chip da data de referência (fica dentro da pílula, à esquerda). */
  seletorData: ReactNode;
}

const MAX_LINHAS = 5;

export function Compositor({
  valor,
  onMudar,
  onEnviar,
  desabilitado,
  erroLocal,
  onFoco,
  onDesfoco,
  refCampo,
  tema,
  seletorData,
}: CompositorProps) {
  const idCampo = useId();
  const idReacao = `${idCampo}-reacao`;
  const idErro = `${idCampo}-erro`;
  const restantes = LIMITES.PERGUNTA_MAX_CARACTERES - valor.length;
  const perto = valor.length >= 400;
  const suportaVoz = useSuporteDitado();
  const ditado = useDitado((t) => onMudar(t.slice(0, LIMITES.PERGUNTA_MAX_CARACTERES)));

  // Cresce de 1 a 5 linhas.
  useLayoutEffect(() => {
    const campo = refCampo.current;
    if (!campo) return;
    campo.style.height = "auto";
    const css = getComputedStyle(campo);
    const linha = parseFloat(css.lineHeight) || 26;
    const teto = linha * MAX_LINHAS + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
    campo.style.height = `${Math.min(campo.scrollHeight, teto)}px`;
    campo.style.overflowY = campo.scrollHeight > teto ? "auto" : "hidden";
  }, [valor, refCampo]);

  function aoTeclar(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (!desabilitado) onEnviar();
  }

  return (
    <div className={estilos.compositor}>
      <ReacaoLina id={idReacao} tema={tema} visivel={valor.trim() !== ""} />

      <form
        className={estilos.pilula}
        onSubmit={(e) => {
          e.preventDefault();
          if (!desabilitado) onEnviar();
        }}
      >
        <label className="visualmente-oculto" htmlFor={idCampo}>
          Sua pergunta para a Lina
        </label>
        <textarea
          id={idCampo}
          ref={refCampo}
          className={estilos.texto}
          rows={1}
          maxLength={LIMITES.PERGUNTA_MAX_CARACTERES}
          placeholder={ditado.ouvindo ? "Ouvindo… pode falar" : "Escreva sua dúvida sobre as regras…"}
          value={valor}
          onChange={(e) => onMudar(e.target.value)}
          onKeyDown={aoTeclar}
          onFocus={onFoco}
          onBlur={onDesfoco}
          aria-describedby={erroLocal ? `${idReacao} ${idErro}` : idReacao}
          aria-invalid={erroLocal ? true : undefined}
        />
        <div className={estilos.barra}>
          {seletorData}
          {perto ? (
            <span className={[estilos.contador, estilos.contadorAlto].join(" ")}>faltam {restantes}</span>
          ) : null}
          {suportaVoz ? (
            <button
              type="button"
              className={[estilos.mic, ditado.ouvindo ? estilos.micAtivo : ""].filter(Boolean).join(" ")}
              onClick={() => (ditado.ouvindo ? ditado.parar() : ditado.iniciar(valor))}
              disabled={desabilitado}
              aria-pressed={ditado.ouvindo}
              aria-label={ditado.ouvindo ? "Parar de ouvir" : "Falar a pergunta"}
              title={ditado.ouvindo ? "Parar de ouvir" : "Falar a pergunta"}
            >
              <IconeOpcao nome={ditado.ouvindo ? "parar" : "microfone"} tamanho={22} />
            </button>
          ) : null}
          <motion.button
            type="submit"
            className={["peca", "cor-coral", estilos.botao].join(" ")}
            disabled={desabilitado}
            whileTap={desabilitado ? undefined : { scaleX: 1.04, scaleY: 0.94, y: 2 }}
            transition={MOLAS.firme}
          >
            <span>Perguntar</span>
            <Icone nome="enviar" tamanho={20} />
          </motion.button>
        </div>
      </form>

      {ditado.ouvindo ? (
        <p className={estilos.ouvindo} role="status">
          <span className={estilos.onda} aria-hidden="true" />
          Ouvindo… pode falar. Depois, toque em Perguntar.
        </p>
      ) : null}
      {ditado.erro ? (
        <p role="alert" className={estilos.erro}>
          {ditado.erro}
        </p>
      ) : null}
      {erroLocal ? (
        <p id={idErro} role="alert" className={estilos.erro}>
          {erroLocal}
        </p>
      ) : null}
    </div>
  );
}
