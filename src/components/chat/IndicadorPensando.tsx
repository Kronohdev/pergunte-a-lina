"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DURACOES, MOLAS } from "@/lib/contratos";
import { Lina } from "@/components/lina/Lina";
import estilos from "./IndicadorPensando.module.css";

export type EtapaPendente = "buscando" | "conferindo" | "concluido";

export interface IndicadorPensandoProps {
  etapa: EtapaPendente;
  demorando: boolean;
  detalhes: (string | null)[];
}

const ETAPAS = [
  { id: "buscando", texto: "Buscando nos documentos…" },
  { id: "conferindo", texto: "Conferindo a fonte…" },
] as const;

const CORES_BOLINHA = ["manteiga", "coral", "petroleo"] as const;

function Bolinhas() {
  const reduzir = useReducedMotion();
  return (
    <span className={estilos.bolinhas} aria-hidden="true">
      {CORES_BOLINHA.map((cor, i) => (
        <motion.span
          key={cor}
          className={["bolinha-dado", `cor-${cor}`, estilos.bolinha].join(" ")}
          animate={reduzir ? { y: 0 } : { y: [0, -5, 0] }}
          transition={reduzir ? { duration: 0 } : { duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

/**
 * Cartão leve "pensando": a Lina em pose "pensando" e as etapas (buscando, conferindo) numa linha animada.
 * Componente isolado: a próxima etapa troca este arquivo pela animação da equipe de agentes da Lina,
 * mantendo estas mesmas props (etapa, demorando, detalhes).
 */
export function IndicadorPensando({ etapa, demorando, detalhes }: IndicadorPensandoProps) {
  const reduzir = useReducedMotion();
  const indice = etapa === "buscando" ? 0 : 1;
  const atual = ETAPAS[indice];
  const detalhe = etapa === "concluido" ? detalhes[1] ?? detalhes[0] : null;

  return (
    <motion.div
      className={["papel", estilos.cartao].join(" ")}
      style={{ transformOrigin: "0% 0%" }}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 20, scaleX: 0.95, scaleY: 0.85 }}
      animate={reduzir ? { opacity: 1 } : { opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
      transition={reduzir ? { duration: DURACOES.media } : { ...MOLAS.massa, delay: 0.1 }}
    >
      <Lina pose="pensando" altura={76} animacao="balancar" className={estilos.lina} />
      <div className={estilos.texto}>
        <div className={estilos.linha}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={atual.id}
              className={estilos.etapa}
              initial={{ opacity: 0, y: reduzir ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduzir ? 0 : -6 }}
              transition={{ duration: 0.18 }}
            >
              {etapa === "concluido" ? "Pronto, vou mostrar." : atual.texto}
            </motion.span>
          </AnimatePresence>
          {etapa === "concluido" ? null : <Bolinhas />}
        </div>
        <div className={estilos.passos} aria-hidden="true">
          {ETAPAS.map((e, i) => (
            <span key={e.id} className={[estilos.passo, i <= indice ? estilos.passoFeito : ""].filter(Boolean).join(" ")} />
          ))}
        </div>
        {detalhe ? <p className={estilos.detalhe}>{detalhe}</p> : null}
        {demorando ? (
          <motion.p className={estilos.demora} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURACOES.media }}>
            Está demorando um pouco mais que o normal…
          </motion.p>
        ) : null}
      </div>
    </motion.div>
  );
}
