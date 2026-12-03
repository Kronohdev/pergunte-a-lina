"use client";

import { useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { EASE } from "@/lib/contratos";
import { duracaoContagem } from "./NumeroAnimado";
import estilos from "./Aneis.module.css";

export interface FatiaAnel {
  valor: number;
  total: number;
  /** Cor CSS do arco, ex.: "var(--menta)". */
  cor: string;
  rotulo: string;
}

export interface AneisProps {
  fatias: FatiaAnel[];
  tamanho: number;
  espessura?: number;
  centro?: ReactNode;
  className?: string;
}

const FORMATO = new Intl.NumberFormat("pt-BR");

/** Anéis concêntricos (de fora para dentro), cada um com a fração valor/total. */
export function Aneis({ fatias, tamanho, espessura = 14, centro, className }: AneisProps) {
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { once: true, amount: 0.3 });
  const meio = tamanho / 2;
  const rotuloImagem = fatias.map((f) => `${f.rotulo}: ${FORMATO.format(f.valor)} de ${FORMATO.format(f.total)}`).join("; ");

  return (
    <div
      ref={ref}
      className={[estilos.aneis, className].filter(Boolean).join(" ")}
      style={{ width: tamanho, height: tamanho }}
    >
      <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} role="img" aria-label={rotuloImagem}>
        {fatias.map((f, i) => {
          const raio = meio - espessura / 2 - 2 - i * (espessura + 6);
          if (raio <= 0) return null;
          const comprimento = 2 * Math.PI * raio;
          const fracao = f.total > 0 ? Math.min(1, Math.max(0, f.valor / f.total)) : 0;
          const final = comprimento * (1 - fracao);
          const mostrarFinal = reduzir || visivel;
          return (
            <g key={i} transform={`rotate(-90 ${meio} ${meio})`}>
              <circle cx={meio} cy={meio} r={raio} fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth={espessura} />
              {fracao > 0 ? (
                <motion.circle
                  cx={meio}
                  cy={meio}
                  r={raio}
                  fill="none"
                  stroke={f.cor}
                  strokeWidth={espessura}
                  strokeLinecap="round"
                  strokeDasharray={comprimento}
                  initial={{ strokeDashoffset: reduzir ? final : comprimento }}
                  animate={{ strokeDashoffset: mostrarFinal ? final : comprimento }}
                  transition={
                    reduzir
                      ? { duration: 0 }
                      : { duration: duracaoContagem(f.valor), ease: EASE.saida, delay: i * 0.12 }
                  }
                />
              ) : null}
            </g>
          );
        })}
      </svg>
      {centro ? <div className={estilos.centro}>{centro}</div> : null}
    </div>
  );
}
