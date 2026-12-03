"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { EASE, MOLAS } from "@/lib/contratos";

const FORMATO = new Intl.NumberFormat("pt-BR");

export interface NumeroAnimadoProps {
  valor: number;
  /** Se informado, mostra "/total" menor ao lado. */
  total?: number;
  /** Texto lido por leitores de tela (o visual é aria-hidden). */
  rotuloLeitor: string;
  className?: string;
  /** Classe do "/total" (por padrão, 50% do tamanho). */
  classeTotal?: string;
}

/** Duração da contagem, em segundos (brief 6.7). Compartilhada com os anéis. */
export function duracaoContagem(valor: number): number {
  return Math.min(1.6, 0.9 + 0.3 * Math.log10(Math.max(0, valor) + 1));
}

export function NumeroAnimado({ valor, total, rotuloLeitor, className, classeTotal }: NumeroAnimadoProps) {
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const visivel = useInView(ref, { once: true, amount: 0.5 });
  // Começa no valor real: o HTML do servidor (e capturas, leitores sem JS) mostra o número certo.
  const contador = useMotionValue(valor);
  const texto = useTransform(contador, (v) => FORMATO.format(Math.round(v)));
  const [assentado, setAssentado] = useState(false);

  // No cliente, antes da pintura, zera para a contagem (só se ainda não estiver visível).
  useLayoutEffect(() => {
    if (!reduzir) contador.set(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (reduzir) {
      contador.set(valor);
      return;
    }
    if (!visivel) return;
    const controle = animate(contador, valor, {
      duration: duracaoContagem(valor),
      ease: EASE.saida,
      onComplete: () => setAssentado(true),
    });
    return () => controle.stop();
  }, [visivel, valor, reduzir, contador]);

  const digitos = FORMATO.format(Math.round(valor)).length;

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true" className="numero-animado" style={{ display: "inline-flex", alignItems: "baseline" }}>
        <motion.span
          style={{
            display: "inline-block",
            minWidth: `${digitos}ch`,
            fontVariantNumeric: "lining-nums tabular-nums",
            transformOrigin: "50% 100%",
          }}
          animate={assentado && !reduzir ? { scaleY: [0.92, 1] } : { scaleY: 1 }}
          transition={MOLAS.massa}
        >
          {texto}
        </motion.span>
        {total !== undefined ? (
          <span className={classeTotal} style={classeTotal ? undefined : { fontSize: "0.5em" }}>
            /{FORMATO.format(total)}
          </span>
        ) : null}
      </span>
      <span className="visualmente-oculto">{rotuloLeitor}</span>
    </span>
  );
}
