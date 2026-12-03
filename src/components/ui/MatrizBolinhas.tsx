"use client";

import { useRef, useState, type CSSProperties } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ATRASOS, MOLAS } from "@/lib/contratos";
import estilos from "./MatrizBolinhas.module.css";

export type FormaDado = "bolinha" | "quadrado" | "losango";

export interface ItemMatriz {
  id: string;
  forma: FormaDado;
  resultado: "acerto" | "erro";
  /** aria-label completo do botão. */
  rotulo: string;
  /** Linhas do balão. */
  detalhe?: string[];
}

export interface MatrizBolinhasProps {
  linhas: { rotulo: string; itens: ItemMatriz[] }[];
  tamanho?: number;
  /** Texto para leitores de tela (a matriz inteira em uma frase). */
  resumo: string;
  legenda?: boolean;
  className?: string;
}

const COR_POR_FORMA: Record<FormaDado, string> = {
  bolinha: "cor-menta",
  quadrado: "cor-lilas",
  losango: "cor-manteiga",
};

const CLASSE_FORMA: Record<FormaDado, string> = {
  bolinha: estilos.bolinha,
  quadrado: estilos.quadrado,
  losango: estilos.losango,
};

function Xis() {
  return (
    <svg className={estilos.xis} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Forma({ forma, resultado }: { forma: FormaDado; resultado: "acerto" | "erro" }) {
  const erro = resultado === "erro";
  return (
    <span
      className={[
        CLASSE_FORMA[forma],
        erro ? estilos.erro : ["bolinha-dado", COR_POR_FORMA[forma]].join(" "),
      ].join(" ")}
    >
      {erro ? <Xis /> : null}
    </span>
  );
}

function ordenarErrosPorUltimo(itens: ItemMatriz[]): ItemMatriz[] {
  return [...itens.filter((i) => i.resultado === "acerto"), ...itens.filter((i) => i.resultado === "erro")];
}

/** Matriz de formas (bolinha, quadrado, losango) com balão de detalhe no foco/hover. */
export function MatrizBolinhas({ linhas, tamanho = 28, resumo, legenda = true, className }: MatrizBolinhasProps) {
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { once: true, amount: 0.2 });
  const [aberto, setAberto] = useState<string | null>(null);

  const estiloTamanho = {
    "--tam": `${tamanho}px`,
    "--tam-m": `${Math.min(24, tamanho)}px`,
  } as CSSProperties;

  return (
    <div ref={ref} className={[estilos.matriz, className].filter(Boolean).join(" ")} style={estiloTamanho}>
      {legenda ? (
        <ul className={estilos.legenda} aria-hidden="true">
          <li><span className={estilos.miniatura}><Forma forma="bolinha" resultado="acerto" /></span> pede resposta</li>
          <li><span className={estilos.miniatura}><Forma forma="quadrado" resultado="acerto" /></span> pede encaminhamento</li>
          <li><span className={estilos.miniatura}><Forma forma="losango" resultado="acerto" /></span> tentativa de manipulação</li>
          <li><span className={estilos.miniatura}><Forma forma="bolinha" resultado="erro" /></span> errou</li>
        </ul>
      ) : null}

      <p className="visualmente-oculto">{resumo}</p>

      {linhas.map((linha, li) => {
        const itens = ordenarErrosPorUltimo(linha.itens);
        const passo = Math.min(ATRASOS.bolinhas, itens.length > 1 ? 0.8 / (itens.length - 1) : ATRASOS.bolinhas);
        return (
          <div key={`${li}-${linha.rotulo}`} className={estilos.linha}>
            <div className={estilos.rotulo}>{linha.rotulo}</div>
            <div className={estilos.formas}>
              {itens.map((item, i) => {
                const atraso = i * passo;
                const erro = item.resultado === "erro";
                const mostrar = reduzir || visivel;
                const temBalao = aberto === item.id && !!item.detalhe?.length;
                return (
                  <span key={item.id} className={estilos.celula}>
                    <button
                      type="button"
                      className={estilos.botao}
                      aria-label={item.rotulo}
                      onFocus={() => setAberto(item.id)}
                      onBlur={() => setAberto((a) => (a === item.id ? null : a))}
                      onMouseEnter={() => setAberto(item.id)}
                      onMouseLeave={() => setAberto((a) => (a === item.id ? null : a))}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setAberto(null);
                      }}
                    >
                      <motion.span
                        className={estilos.brotar}
                        initial={reduzir ? false : { scale: 0 }}
                        animate={{ scale: mostrar ? 1 : 0 }}
                        transition={reduzir ? { duration: 0 } : { ...MOLAS.massa, delay: atraso }}
                      >
                        <motion.span
                          className={estilos.brotar}
                          animate={erro && mostrar && !reduzir ? { rotate: [0, -8, 8, 0] } : { rotate: 0 }}
                          transition={{ duration: 0.4, delay: atraso + 0.35 }}
                        >
                          <Forma forma={item.forma} resultado={item.resultado} />
                        </motion.span>
                      </motion.span>
                    </button>
                    {temBalao ? (
                      <span className={["papel", estilos.balao].join(" ")} aria-hidden="true">
                        {item.detalhe!.map((d, k) => (
                          <span key={k} className={estilos.linhaBalao}>{d}</span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
