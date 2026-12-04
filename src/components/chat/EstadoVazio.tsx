"use client";

import { motion, useReducedMotion } from "motion/react";
import { DURACOES, MOLAS, type PoseLina } from "@/lib/contratos";
import { Lina } from "@/components/lina/Lina";
import estilos from "./EstadoVazio.module.css";

const PERGUNTAS = [
  "Posso pedir resgate antes de 30 dias?",
  "Qual é o aporte mínimo?",
  "Meu filho pode ser cotista?",
] as const;

const LIMITES_TESTE = ["Quanto vou pagar de imposto de renda?", "Vale a pena investir agora?"] as const;

interface EstadoVazioProps {
  onEscolher: (pergunta: string) => void;
  /** A Lina muda de pose conforme o tema do que a pessoa digita. */
  pose: PoseLina;
  pulso: number;
  inclinada: boolean;
}

export function EstadoVazio({ onEscolher, pose, pulso, inclinada }: EstadoVazioProps) {
  const reduzir = useReducedMotion();
  const saida = (i: number, total: number) => ({
    opacity: 0,
    y: reduzir ? 0 : 8,
    transition: { duration: DURACOES.rapida, delay: (total - 1 - i) * 0.03 },
  });

  return (
    <motion.div
      className={estilos.vazio}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduzir ? 0 : 8, transition: { duration: DURACOES.rapida, delay: 0.1 } }}
      transition={reduzir ? { duration: DURACOES.media } : MOLAS.entrada}
    >
      <div className={estilos.palco}>
        <span className={["bloco", "cor-pessego", estilos.pedestal].join(" ")} aria-hidden="true" />
        <Lina
          pose={pose}
          altura={150}
          animacao="respirar"
          decorativa={false}
          inclinada={inclinada}
          pulso={pulso}
          prioridade
          className={estilos.lina}
        />
      </div>

      <h1 id="titulo-chat" className={["display", estilos.titulo].join(" ")}>
        Pergunte. <em>Veja de onde veio.</em>
      </h1>
      <p className={estilos.saudacao}>Oi! O que você quer saber?</p>

      <div className={estilos.chips}>
        {PERGUNTAS.map((p, i) => (
          <motion.button
            key={p}
            type="button"
            className={["peca", "cor-creme", estilos.chip].join(" ")}
            onClick={() => onEscolher(p)}
            exit={saida(i, PERGUNTAS.length)}
          >
            {p}
          </motion.button>
        ))}
      </div>

      <div className={estilos.limites} role="group" aria-label="Teste os limites">
        <p className={estilos.rotulo}>Teste os limites</p>
        <div className={estilos.chips}>
          {LIMITES_TESTE.map((p, i) => (
            <motion.button
              key={p}
              type="button"
              className={estilos.chipDiscreto}
              onClick={() => onEscolher(p)}
              exit={saida(i, LIMITES_TESTE.length)}
            >
              {p}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
