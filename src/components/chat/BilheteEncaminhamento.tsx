"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { DURACOES, MOLAS, TEXTOS_ENCAMINHAMENTO, type RespostaLina } from "@/lib/contratos";
import { Icone } from "@/components/ui/Icone";
import estilos from "./BilheteEncaminhamento.module.css";

/** Bilhete lilás pequeno: protocolo, uma frase curta e o caminho para ver a fila. */
export function BilheteEncaminhamento({
  encaminhamento,
  animar = false,
}: {
  encaminhamento: NonNullable<RespostaLina["encaminhamento"]>;
  animar?: boolean;
}) {
  const reduzir = useReducedMotion();
  const frase = (TEXTOS_ENCAMINHAMENTO[encaminhamento.motivo] ?? TEXTOS_ENCAMINHAMENTO.erro_interno).frase;

  const conteudo = (
    <>
      <div className={estilos.protocolo}>
        <Icone nome="pessoa" tamanho={18} />
        <span className={estilos.rotulo}>Protocolo</span>
        <b className={estilos.codigo}>{encaminhamento.protocolo ?? "registrado"}</b>
      </div>
      <p className={estilos.frase}>{frase}</p>
      <Link href="/assessor" className={estilos.link} transitionTypes={["nav-frente"]}>
        Como funciona a fila
        <Icone nome="seta" tamanho={16} />
      </Link>
    </>
  );

  if (!animar) return <div className={estilos.bilhete}>{conteudo}</div>;

  return (
    <motion.div
      className={estilos.bilhete}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 14, rotate: 1 }}
      animate={reduzir ? { opacity: 1 } : { opacity: 1, y: 0, rotate: 0 }}
      transition={reduzir ? { duration: DURACOES.media } : { ...MOLAS.massa, delay: 0.5 }}
    >
      {conteudo}
    </motion.div>
  );
}
