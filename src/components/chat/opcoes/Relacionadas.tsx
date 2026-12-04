"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOLAS } from "@/lib/contratos";
import estilos from "./Opcoes.module.css";

export function Relacionadas({ perguntas, onPerguntar }: { perguntas: string[]; onPerguntar: (p: string) => void }) {
  const reduzir = useReducedMotion();
  if (perguntas.length === 0) return null;
  return (
    <div className={estilos.relacionadas}>
      <p className={estilos.relacionadasTitulo}>Você também pode perguntar</p>
      <ul className={estilos.chips}>
        {perguntas.slice(0, 3).map((p, i) => (
          <motion.li
            key={p}
            initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduzir ? { duration: 0.2 } : { ...MOLAS.entrada, delay: 0.05 * i }}
          >
            <button type="button" className={estilos.chip} onClick={() => onPerguntar(p)}>
              {p}
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
