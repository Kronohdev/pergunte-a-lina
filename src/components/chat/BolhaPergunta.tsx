"use client";

import { motion, useReducedMotion } from "motion/react";
import { DURACOES, MOLAS } from "@/lib/contratos";
import estilos from "./BolhaPergunta.module.css";

/** Voz da pessoa: peça coral à direita. */
export function BolhaPergunta({ texto, animar }: { texto: string; animar: boolean }) {
  const reduzir = useReducedMotion();
  const classes = ["peca", "cor-coral", estilos.bolha].join(" ");

  const conteudo = (
    <>
      <span className={estilos.sobrelinha}>VOCÊ</span>
      <span className={estilos.texto}>{texto}</span>
    </>
  );

  if (!animar) return <div className={classes}>{conteudo}</div>;

  return (
    <motion.div
      className={classes}
      style={{ transformOrigin: "100% 100%" }}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 24, scaleX: 0.94, scaleY: 0.8 }}
      animate={reduzir ? { opacity: 1 } : { opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
      transition={reduzir ? { duration: DURACOES.media } : MOLAS.massa}
    >
      {conteudo}
    </motion.div>
  );
}
