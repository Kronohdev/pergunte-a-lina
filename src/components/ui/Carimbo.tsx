"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { MOLAS } from "@/lib/contratos";
import { Icone, type NomeIcone } from "./Icone";
import estilos from "./Carimbo.module.css";

export type TipoCarimbo = "ok" | "pessoa" | "recusa" | "fonte" | "limite";

const PADRAO: Record<TipoCarimbo, { texto: string; icone: NomeIcone; classe: string }> = {
  ok: { texto: "Respondido com fonte", icone: "check", classe: estilos.ok },
  pessoa: { texto: "Encaminhado a uma pessoa", icone: "pessoa", classe: estilos.pessoa },
  recusa: { texto: "Instrução recusada", icone: "escudo-x", classe: estilos.recusa },
  fonte: { texto: "Trecho conferido", icone: "documento", classe: estilos.fonte },
  limite: { texto: "Muitas perguntas seguidas", icone: "relogio", classe: estilos.limite },
};

export function Carimbo({
  tipo,
  grande,
  animar,
  children,
  className,
}: {
  tipo: TipoCarimbo;
  grande?: boolean;
  animar?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const reduzir = useReducedMotion();
  const info = PADRAO[tipo];
  const classes = [
    estilos.carimbo,
    info.classe,
    grande ? estilos.grande : "",
    tipo === "recusa" ? "" : "peca",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const conteudo =
    tipo === "fonte" ? (
      <>
        <Icone nome={info.icone} tamanho={grande ? 22 : 20} />
        <span className={estilos.duasLinhas}>{children ?? info.texto}</span>
      </>
    ) : (
      <>
        <Icone nome={info.icone} tamanho={grande ? 20 : 17} />
        <span>{children ?? info.texto}</span>
      </>
    );

  if (!animar) {
    return <span className={classes}>{conteudo}</span>;
  }

  const rotacaoFinal = tipo === "recusa" ? -4 : tipo === "fonte" ? 0 : -2;
  const inicial = reduzir
    ? { opacity: 0, rotate: rotacaoFinal }
    : tipo === "recusa"
      ? { scale: 1.6, rotate: -16, opacity: 0 }
      : { scale: 0.8, rotate: rotacaoFinal, opacity: 0 };
  const final = reduzir
    ? { opacity: 1, rotate: rotacaoFinal }
    : { scale: 1, rotate: rotacaoFinal, opacity: 1 };

  return (
    <motion.span
      className={`${classes} ${estilos.animado}`}
      initial={inicial}
      animate={final}
      transition={tipo === "recusa" ? MOLAS.elastica : MOLAS.firme}
    >
      {conteudo}
    </motion.span>
  );
}
