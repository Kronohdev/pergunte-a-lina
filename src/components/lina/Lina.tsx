"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useAnimate, useInView, useReducedMotion } from "motion/react";
import { MOLAS, POSES_LINA, type PoseLina } from "@/lib/contratos";
import type { AnimacaoLina } from "./estadosLina";
import estilos from "./Lina.module.css";

export type { AnimacaoLina } from "./estadosLina";

export interface LinaProps {
  pose: PoseLina;
  /** Altura em px na tela (a largura sai da proporção de POSES_LINA). Padrão 240. */
  altura?: number;
  /** Animação ociosa. Padrão "flutuar". */
  animacao?: AnimacaoLina;
  prioridade?: boolean;
  /** Padrão true: alt="" e aria-hidden. false usa o alt de POSES_LINA. */
  decorativa?: boolean;
  /** Inclina para o campo de texto (rotate -3, x -6). */
  inclinada?: boolean;
  /** Cada mudança de valor dispara um "aceno" (scaleY [1, 1.015, 1] em 220 ms). */
  pulso?: number;
  className?: string;
}

const ORIGEM_PES = { transformOrigin: "50% 100%" } as const;
const LOOP = { repeat: Infinity, ease: "easeInOut" } as const;

/** Camada da animação ociosa. Pausada (valores de repouso) quando `ativa` é falso. */
function Ociosa({ animacao, ativa, children }: { animacao: AnimacaoLina; ativa: boolean; children: ReactNode }) {
  if (animacao === "nenhuma") return <>{children}</>;

  if (animacao === "respirar") {
    return (
      <motion.div
        style={ORIGEM_PES}
        animate={ativa ? { scaleY: [1, 1.012, 1] } : { scaleY: 1 }}
        transition={ativa ? { duration: 3.6, ...LOOP } : { duration: 0.2 }}
      >
        {children}
      </motion.div>
    );
  }

  if (animacao === "balancar") {
    return (
      <motion.div
        style={ORIGEM_PES}
        animate={ativa ? { rotate: [-1.5, 1.5, -1.5] } : { rotate: 0 }}
        transition={ativa ? { duration: 2.4, ...LOOP } : { duration: 0.2 }}
      >
        {children}
      </motion.div>
    );
  }

  const flutua = (
    <motion.div
      animate={ativa ? { y: [0, -12, 0] } : { y: 0 }}
      transition={ativa ? { duration: 6, ...LOOP } : { duration: 0.2 }}
    >
      {animacao === "acenar" ? (
        <motion.div
          style={ORIGEM_PES}
          animate={ativa ? { rotate: [0, -2.5, 2, 0] } : { rotate: 0 }}
          transition={ativa ? { duration: 2.4, repeat: Infinity, repeatDelay: 1.2 } : { duration: 0.2 }}
        >
          {children}
        </motion.div>
      ) : (
        children
      )}
    </motion.div>
  );
  return flutua;
}

/** Gesto único ao chegar: comemorando pula, alerta balança. */
function Chegada({ pose, reduzir, children }: { pose: PoseLina; reduzir: boolean; children: ReactNode }) {
  const [escopo, animar] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (reduzir || !escopo.current) return;
    if (pose === "comemorando") {
      const c = animar(escopo.current, { y: [0, -18, 0] }, { duration: 0.55, delay: 0.25, ease: "easeOut" });
      return () => c.stop();
    }
    if (pose === "alerta") {
      const c = animar(escopo.current, { rotate: [0, -2, 0] }, { duration: 0.5, delay: 0.25, ease: "easeInOut" });
      return () => c.stop();
    }
  }, [pose, reduzir, animar, escopo]);
  return (
    <div ref={escopo} style={ORIGEM_PES}>
      {children}
    </div>
  );
}

export function Lina({
  pose,
  altura = 240,
  animacao = "flutuar",
  prioridade = false,
  decorativa = true,
  inclinada = false,
  pulso,
  className,
}: LinaProps) {
  const reduzir = useReducedMotion() ?? false;
  const raiz = useRef<HTMLDivElement>(null);
  const visivel = useInView(raiz);
  const [escopoAceno, animarAceno] = useAnimate<HTMLDivElement>();
  const primeiroPulso = useRef(true);

  const info = POSES_LINA[pose];
  const largura = Math.round((altura * info.largura) / info.altura);
  const ativa = visivel && !reduzir;
  const sombraViva = ativa && (animacao === "flutuar" || animacao === "acenar");

  useEffect(() => {
    if (primeiroPulso.current) {
      primeiroPulso.current = false;
      return;
    }
    if (reduzir || pulso === undefined || !escopoAceno.current) return;
    animarAceno(escopoAceno.current, { scaleY: [1, 1.015, 1] }, { duration: 0.22 });
  }, [pulso, reduzir, animarAceno, escopoAceno]);

  const plop = pose === "bracos-cruzados" ? { scaleX: 1.06, scaleY: 0.88 } : { scaleX: 1.04, scaleY: 0.92 };

  return (
    <div
      ref={raiz}
      className={[estilos.lina, className].filter(Boolean).join(" ")}
      style={{ width: largura, height: altura }}
    >
      <motion.div
        className={estilos.inclinacao}
        style={ORIGEM_PES}
        animate={inclinada && !reduzir ? { rotate: -3, x: -6 } : { rotate: 0, x: 0 }}
        transition={MOLAS.suave}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pose}
            className={estilos.corpo}
            style={ORIGEM_PES}
            initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 8, ...plop }}
            animate={{ opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
            exit={{ opacity: 0, scale: reduzir ? 1 : 0.96, transition: { duration: 0.16, ease: "easeIn" } }}
            transition={reduzir ? { duration: 0.2 } : MOLAS.pose}
          >
            <Chegada pose={pose} reduzir={reduzir}>
              <Ociosa animacao={animacao} ativa={ativa}>
                <div ref={escopoAceno} style={ORIGEM_PES}>
                  <Image
                    className={estilos.imagem}
                    src={info.src}
                    alt={decorativa ? "" : info.alt}
                    aria-hidden={decorativa ? true : undefined}
                    width={info.largura}
                    height={info.altura}
                    style={{ width: largura, height: altura }}
                    draggable={false}
                    priority={prioridade}
                  />
                </div>
              </Ociosa>
            </Chegada>
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <motion.span
        aria-hidden="true"
        className={estilos.sombra}
        animate={sombraViva ? { scaleX: [1, 0.9, 1] } : { scaleX: 1 }}
        transition={sombraViva ? { duration: 6, ...LOOP } : { duration: 0.2 }}
      />
    </div>
  );
}
