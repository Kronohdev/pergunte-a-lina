"use client";

import { useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { EASE } from "@/lib/contratos";
import estilos from "./MarcaTexto.module.css";

/** Marca-texto manteiga. Com `animar`, o grifo "corre" da esquerda para a direita (uma vez). */
export function MarcaTexto({ children, animar = false, atraso = 0 }: { children: ReactNode; animar?: boolean; atraso?: number }) {
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const visivel = useInView(ref, { once: true });

  if (!animar || reduzir) {
    return <mark className={estilos.marca}>{children}</mark>;
  }

  return (
    <motion.mark
      ref={ref}
      className={estilos.marca}
      initial={{ backgroundSize: "0% 80%" }}
      animate={{ backgroundSize: visivel ? "100% 80%" : "0% 80%" }}
      transition={{ duration: 0.6, ease: EASE.saida, delay: atraso }}
    >
      {children}
    </motion.mark>
  );
}
