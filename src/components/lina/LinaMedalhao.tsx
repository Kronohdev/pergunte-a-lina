"use client";

import type { PoseLina } from "@/lib/contratos";
import { Lina } from "./Lina";
import estilos from "./LinaExtras.module.css";

/** Círculo claro com a Lina embaixo (console escuro, halo das poses). Decorativo. */
export function LinaMedalhao({ pose, tamanho = 200 }: { pose: PoseLina; tamanho?: number }) {
  return (
    <span
      className={["peca", "cor-creme", estilos.medalhao].join(" ")}
      style={{ width: tamanho, height: tamanho }}
      aria-hidden="true"
    >
      <Lina className={estilos.medalhaoLina} pose={pose} altura={Math.round(tamanho * 0.85)} animacao="respirar" />
    </span>
  );
}
