"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { EASE } from "@/lib/contratos";
import estilos from "./Seguranca.module.css";

/** Soma de 2 em 2 horas (24 valores → 12). */
export function somarDeDuasEmDuas(valores: number[]): number[] {
  const saida: number[] = [];
  for (let i = 0; i < valores.length; i += 2) saida.push((valores[i] ?? 0) + (valores[i + 1] ?? 0));
  return saida;
}

function Barras({ valores, cor, mostrar, reduzir }: { valores: number[]; cor: string; mostrar: boolean; reduzir: boolean }) {
  const maximo = Math.max(1, ...valores);
  return (
    <>
      {valores.map((v, i) => {
        const evento = v > 0;
        const altura = evento ? Math.max(30, Math.round((v / maximo) * 100)) : 14;
        return (
          <motion.span
            key={i}
            className={estilos.barra}
            style={{ height: `${altura}%`, background: evento ? cor : "var(--noite-texto-2)" }}
            initial={{ scaleY: reduzir ? 1 : 0 }}
            animate={{ scaleY: mostrar ? 1 : 0 }}
            transition={reduzir ? { duration: 0 } : { duration: 0.45, ease: EASE.saida, delay: i * 0.02 }}
          />
        );
      })}
    </>
  );
}

/** 24 barras (uma por hora); abaixo de 640 px, 12 barras somando de 2 em 2 horas. */
export function Minibarras({ valores, cor }: { valores: number[]; cor: string }) {
  const reduzir = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { once: true, amount: 0.5 });
  const mostrar = reduzir || visivel;
  return (
    <div ref={ref} className={estilos.minibarras} aria-hidden="true">
      <div className={estilos.barras24}>
        <Barras valores={valores} cor={cor} mostrar={mostrar} reduzir={reduzir} />
      </div>
      <div className={estilos.barras12}>
        <Barras valores={somarDeDuasEmDuas(valores)} cor={cor} mostrar={mostrar} reduzir={reduzir} />
      </div>
    </div>
  );
}
