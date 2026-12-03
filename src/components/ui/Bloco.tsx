"use client";

import { motion, useInView } from "motion/react";
import { useRef, type ReactNode } from "react";
import { ATRASOS, MOLAS, type CorMassa } from "@/lib/contratos";

interface BlocoProps {
  cor: CorMassa;
  tamanho?: "kpi" | "p" | "m" | "g" | "xg" | "faixa";
  as?: "div" | "section" | "article" | "li";
  entrar?: boolean;
  indice?: number;
  className?: string;
  children: ReactNode;
  "aria-labelledby"?: string;
  id?: string;
}

export function Bloco({
  cor,
  tamanho,
  as = "div",
  entrar,
  indice,
  className,
  children,
  "aria-labelledby": labelledBy,
  id,
}: BlocoProps) {
  const ref = useRef<HTMLElement | null>(null);
  const visivel = useInView(ref, { once: true, amount: 0.3 });

  const classes = [
    cor === "papel" ? "papel" : `bloco cor-${cor}`,
    tamanho ? `b-${tamanho}` : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const corpo = <div className="bloco-corpo">{children}</div>;

  if (!entrar) {
    const Tag = as;
    return (
      <Tag className={classes} aria-labelledby={labelledBy} id={id}>
        {corpo}
      </Tag>
    );
  }

  const Movel = motion[as];
  return (
    <Movel
      ref={ref as never}
      className={classes}
      aria-labelledby={labelledBy}
      id={id}
      initial={{ y: 24, opacity: 0 }}
      animate={visivel ? { y: 0, opacity: 1 } : { y: 24, opacity: 0 }}
      transition={{ ...MOLAS.entrada, delay: (indice ?? 0) * ATRASOS.blocos }}
    >
      {corpo}
    </Movel>
  );
}
