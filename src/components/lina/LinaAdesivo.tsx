"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOLAS, type PoseLina } from "@/lib/contratos";
import { Lina } from "./Lina";
import estilos from "./LinaExtras.module.css";

/**
 * Adesivo da Lina no canto de uma ficha (celular). O pai precisa de `position: relative`.
 * Com o mesmo `layoutId`, "pula" da ficha anterior para a nova.
 */
export function LinaAdesivo({ pose, altura = 100 }: { pose: PoseLina; altura?: number }) {
  const reduzir = useReducedMotion();

  if (reduzir) {
    return (
      <div className={estilos.adesivo}>
        <Lina pose={pose} altura={altura} animacao="nenhuma" />
      </div>
    );
  }

  return (
    <motion.div className={estilos.adesivo} layoutId="lina-adesivo" transition={MOLAS.viagem}>
      <Lina pose={pose} altura={altura} animacao="nenhuma" />
    </motion.div>
  );
}
