"use client";

import { useEffect, useRef, type Ref } from "react";
import { motion, useReducedMotion } from "motion/react";
import { formatarDataBR, type DataISO } from "@/lib/contratos";
import { Icone } from "@/components/ui/Icone";
import estilos from "./ChipData.module.css";

/** Data curta (DD/MM) quando é do mesmo ano de hoje; completa nos demais casos. */
function dataDoChip(data: DataISO, hoje: DataISO): string {
  const completa = formatarDataBR(data);
  return data.slice(0, 4) === hoje.slice(0, 4) ? completa.slice(0, 5) : completa;
}

/** Chip céu "Regras de DD/MM" que abre o seletor. Mora dentro do compositor. Faz "plop" quando a data muda. */
export function ChipData({
  data,
  hoje,
  aberto,
  onAbrir,
  refChip,
}: {
  data: DataISO;
  hoje: DataISO;
  aberto: boolean;
  onAbrir: () => void;
  refChip: Ref<HTMLButtonElement>;
}) {
  const reduzir = useReducedMotion();
  const montou = useRef(false);
  const primeira = !montou.current;
  useEffect(() => {
    montou.current = true;
  }, []);
  return (
    <button
      ref={refChip}
      type="button"
      className={["peca", "cor-ceu", estilos.chip].join(" ")}
      onClick={onAbrir}
      aria-haspopup="dialog"
      aria-expanded={aberto}
      aria-label={`Regras de ${formatarDataBR(data)}. Trocar a data`}
    >
      <Icone nome="calendario" tamanho={18} />
      <span aria-hidden="true">
        Regras de{" "}
        <motion.span
          key={data}
          className={estilos.data}
          initial={primeira ? false : { scale: 1 }}
          animate={reduzir ? { scale: 1 } : { scale: [1, 1.08, 1] }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          {dataDoChip(data, hoje)}
        </motion.span>
      </span>
    </button>
  );
}
