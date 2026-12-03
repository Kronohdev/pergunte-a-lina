"use client";

import type { CSSProperties } from "react";
import { Bloco } from "@/components/ui/Bloco";
import { NumeroAnimado } from "@/components/ui/NumeroAnimado";
import { Minibarras } from "./Minibarras";
import estilos from "./Seguranca.module.css";

export function KpiConsole({
  rotulo,
  valor,
  porHora,
  cor,
}: {
  rotulo: string;
  valor: number;
  porHora: number[];
  /** Cor CSS do número e das barras com evento. */
  cor: string;
}) {
  return (
    <Bloco cor="noite" tamanho="kpi">
      <div className={estilos.kpi} style={{ "--cor-num": cor } as CSSProperties}>
        <NumeroAnimado valor={valor} rotuloLeitor={`${valor} ${rotulo}`} className={estilos.kpiNumero} />
        <p className={estilos.kpiRotulo}>{rotulo}</p>
        <Minibarras valores={porHora} cor={cor} />
      </div>
    </Bloco>
  );
}
