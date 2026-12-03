"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { FioCitacao } from "@/components/ui/FioCitacao";
import estilos from "./ArranjoFonte.module.css";

/** Fases da coreografia de chegada (brief 6.6-3). 0 = nada ainda, 4 = tudo pronto. */
export type FaseFonte = 0 | 1 | 2 | 3 | 4;

interface Contexto {
  cartaoRef: RefObject<HTMLDivElement | null>;
  alvoRef: RefObject<HTMLElement | null>;
  fase: FaseFonte;
  mudarFase: (f: FaseFonte) => void;
}

const ContextoFonte = createContext<Contexto | null>(null);

export function useArranjoFonte(): Contexto {
  const c = useContext(ContextoFonte);
  if (!c) throw new Error("useArranjoFonte fora de ArranjoFonte");
  return c;
}

/**
 * Contêiner `position: relative` das três colunas. Guarda as referências que o fio precisa
 * (cartão de origem e bloco alvo) e a fase da coreografia, coordenada pela FolhaDocumento.
 */
export function ArranjoFonte({ temFio, children }: { temFio: boolean; children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cartaoRef = useRef<HTMLDivElement>(null);
  const alvoRef = useRef<HTMLElement>(null);
  const [fase, mudarFase] = useState<FaseFonte>(0);

  const valor = useMemo(() => ({ cartaoRef, alvoRef, fase, mudarFase }), [fase]);

  return (
    <ContextoFonte.Provider value={valor}>
      <div ref={containerRef} className={estilos.colunas}>
        {children}
        <FioCitacao
          deRef={cartaoRef}
          paraRef={alvoRef}
          containerRef={containerRef}
          ativo={temFio && fase >= 3}
          animar
        />
      </div>
    </ContextoFonte.Provider>
  );
}
