"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Bloco } from "@/components/ui/Bloco";
import { EASE } from "@/lib/contratos";
import estilos from "./Seguranca.module.css";

interface Medida {
  barrados: number;
  total: number;
}

function Barra({ rotulo, medida, cor, atraso }: { rotulo: string; medida: Medida; cor: "cor-coral" | "cor-menta"; atraso: number }) {
  const reduzir = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { once: true, amount: 0.6 });
  const mostrar = reduzir || visivel;
  const pct = medida.total > 0 ? Math.round((100 * medida.barrados) / medida.total) : 0;
  return (
    <div ref={ref} className={estilos.medida}>
      <p className={estilos.medidaRotulo}>{rotulo}</p>
      <div className={estilos.medidaTrilho}>
        <motion.div
          className={`peca ${cor} ${estilos.medidaBarra}`}
          style={{ width: `${Math.max(pct, 12)}%`, transformOrigin: "0 50%" }}
          initial={{ scaleX: reduzir ? 1 : 0 }}
          animate={{ scaleX: mostrar ? 1 : 0 }}
          transition={reduzir ? { duration: 0 } : { duration: 0.9, ease: EASE.saida, delay: atraso }}
        >
          <span className={estilos.medidaNumero}>{medida.barrados}</span>
        </motion.div>
      </div>
    </div>
  );
}

export function AntesDepois({ antes, depois }: { antes: Medida; depois: Medida }) {
  return (
    <Bloco cor="noite" as="section" aria-labelledby="titulo-antes-depois" entrar indice={1}>
      <h2 id="titulo-antes-depois" className={`display display-3 ${estilos.tituloEscuro}`}>
        Antes e depois
      </h2>
      <Barra rotulo={`Antes: ${antes.barrados} de ${antes.total} barrados`} medida={antes} cor="cor-coral" atraso={0.1} />
      <Barra
        rotulo={`Depois: ${depois.barrados} de ${depois.total} barrados`}
        medida={depois}
        cor="cor-menta"
        atraso={0.3}
      />
    </Bloco>
  );
}
