"use client";

import { usePathname } from "next/navigation";
import { URL_REPOSITORIO } from "@/lib/ui/navegacao";
import estilos from "./Rodape.module.css";

export function Rodape() {
  const pathname = usePathname();
  if (pathname === "/perguntar") return null;

  return (
    <footer className={`envelope ${estilos.rodape}`}>
      <div className={`papel ${estilos.folha}`}>
        <p className={estilos.linha}>Pergunte à Lina · Hacklab Glina 2026 · desafio D-7</p>
        <p className={estilos.aviso}>
          A Lina explica regras; não recomenda investimentos nem promete rentabilidade. Estrutura, documentos e dados
          FICTÍCIOS.
        </p>
        <p className={estilos.links}>
          <a href={`${URL_REPOSITORIO}#como-testar`} target="_blank" rel="noopener noreferrer">
            Como testar
          </a>
          <a href={`${URL_REPOSITORIO}/blob/main/docs/licencas.md`} target="_blank" rel="noopener noreferrer">
            Licenças
          </a>
        </p>
      </div>
    </footer>
  );
}
