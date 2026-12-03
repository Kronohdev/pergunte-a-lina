"use client";

import { Fragment } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LinaAvatar } from "@/components/lina/LinaAvatar";
import { CONFIG_ESTADOS } from "@/components/lina/estadosLina";
import type { TemaDetectado } from "@/components/lina/temaDigitacao";
import estilos from "./ReacaoLina.module.css";

function comNegrito(texto: string) {
  return texto.split(/\*\*(.+?)\*\*/g).map((parte, i) =>
    i % 2 === 1 ? <b key={i}>{parte}</b> : <Fragment key={i}>{parte}</Fragment>,
  );
}

const SEIXOS = { manteiga: estilos.seixoManteiga, lilas: estilos.seixoLilas, framboesa: estilos.seixoFramboesa } as const;

const FRASE_OUVINDO = CONFIG_ESTADOS.ouvindo.legenda ?? "";

/** Balão da Lina acima do campo. Sem aria-live: é lido pelo aria-describedby do campo. */
export function ReacaoLina({ id, tema, visivel }: { id: string; tema: TemaDetectado | null; visivel: boolean }) {
  const reduzir = useReducedMotion();
  const frase = tema?.frase ?? FRASE_OUVINDO;
  const contorno =
    tema?.estado === "tema_recomendacao" ? estilos.contornoLilas : tema?.estado === "tema_manipulacao" ? estilos.contornoFramboesa : "";

  return (
    <div className={[estilos.reacao, visivel ? "" : "visualmente-oculto"].filter(Boolean).join(" ")}>
      <LinaAvatar tamanho={44} cor="manteiga" />
      <div className={["papel", estilos.balao, contorno].filter(Boolean).join(" ")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={frase}
            id={id}
            className={estilos.frase}
            initial={{ opacity: 0, y: reduzir ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {tema?.cor ? <i className={[estilos.seixo, SEIXOS[tema.cor]].join(" ")} aria-hidden="true" /> : null}
            {comNegrito(frase)}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
