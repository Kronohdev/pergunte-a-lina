import { ViewTransition, type ReactNode } from "react";

const TIPOS = {
  "nav-frente": "nav-frente",
  "nav-volta": "nav-volta",
  "nav-lado": "nav-lado",
  default: "none",
} as const;

export function TransicaoPagina({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={TIPOS} exit={TIPOS} default="none">
      {children}
    </ViewTransition>
  );
}
