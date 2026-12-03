"use client";

import { CartaoErro } from "@/components/ui/CartaoErro";
import estilos from "./sistema.module.css";

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="conteudo" data-capitulo="manteiga" tabIndex={-1} className={`envelope ${estilos.erro}`}>
      <CartaoErro codigo="erro_interno" onTentarDeNovo={reset} />
    </main>
  );
}
