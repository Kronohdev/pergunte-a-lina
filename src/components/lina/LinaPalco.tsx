"use client";

import { Fragment } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { EstadoLina, PoseLina } from "@/lib/contratos";
import { CONFIG_ESTADOS } from "./estadosLina";
import { Lina } from "./Lina";
import estilos from "./LinaPalco.module.css";

export interface LinaPalcoProps {
  estado: EstadoLina;
  pose: PoseLina;
  /** Substitui a legenda do estado (já com {tema}/{fonte} trocados). Texto entre ** vira negrito. */
  legenda?: string;
  /** Altura da Lina em px (padrão 320). */
  altura?: number;
  inclinada?: boolean;
  pulso?: number;
  className?: string;
}

function comNegrito(texto: string) {
  return texto.split(/\*\*(.+?)\*\*/g).map((parte, i) =>
    i % 2 === 1 ? <b key={i}>{parte}</b> : <Fragment key={i}>{parte}</Fragment>,
  );
}

/**
 * Palco da Lina (só telas largas): bloco colorido que muda de cor com o estado,
 * sobrelinha, balão e a Lina ancorada embaixo à direita.
 * Não tem aria-live: a região ao vivo é do chat.
 */
export function LinaPalco({ estado, pose, legenda, altura = 320, inclinada, pulso, className }: LinaPalcoProps) {
  const reduzir = useReducedMotion();
  const config = CONFIG_ESTADOS[estado];
  const cor = config.corPalco ?? "creme";
  const texto = legenda ?? config.legenda;

  return (
    <div className={["bloco", `cor-${cor}`, estilos.palco, className].filter(Boolean).join(" ")}>
      {config.sobrelinha ? <p className={["sobrelinha", estilos.sobrelinha].join(" ")}>{config.sobrelinha}</p> : null}

      <div className={estilos.baloeira}>
        <AnimatePresence mode="wait" initial={false}>
          {texto ? (
            <motion.p
              key={texto}
              className={["papel", estilos.balao].join(" ")}
              initial={{ opacity: 0, y: reduzir ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {comNegrito(texto)}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>

      <Lina
        className={estilos.lina}
        pose={pose}
        altura={altura}
        animacao={config.ociosa}
        inclinada={inclinada}
        pulso={pulso}
      />
    </div>
  );
}
