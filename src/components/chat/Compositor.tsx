"use client";

import { useId, useLayoutEffect, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { motion } from "motion/react";
import { LIMITES, MOLAS } from "@/lib/contratos";
import type { TemaDetectado } from "@/components/lina/temaDigitacao";
import { Icone } from "@/components/ui/Icone";
import { ReacaoLina } from "./ReacaoLina";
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
          placeholder="Escreva sua dúvida sobre as regras…"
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

      {erroLocal ? (
        <p id={idErro} role="alert" className={estilos.erro}>
          {erroLocal}
        </p>
      ) : null}
    </div>
  );
}
