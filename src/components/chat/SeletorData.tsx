"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { motion } from "motion/react";
import {
  ATALHOS_DATA,
  LIMITES,
  MOLAS,
  dataReferenciaValida,
  type DataISO,
} from "@/lib/contratos";
import { Botao } from "@/components/ui/Botao";
import estilos from "./SeletorData.module.css";

export interface SeletorDataProps {
  aberto: boolean;
  data: DataISO;
  hoje: DataISO;
  onMudar: (d: DataISO | null) => void;
  onFechar: () => void;
  ancora: RefObject<HTMLElement | null>;
}

function Corpo({
  data,
  hoje,
  onMudar,
  onFechar,
}: Pick<SeletorDataProps, "data" | "hoje" | "onMudar" | "onFechar">) {
  const [outra, setOutra] = useState<string>(data);
  const valida = dataReferenciaValida(outra);

  return (
    <motion.div
      className={estilos.corpo}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={MOLAS.entrada}
    >
      <h2 className={estilos.titulo}>Ver as regras de qual data?</h2>
      <p className={estilos.texto}>As regras mudam com o tempo. Escolha a data para a qual você quer a resposta.</p>

      <div className={estilos.atalhos}>
        {ATALHOS_DATA.map((a) => (
          <button
            key={a.id}
            type="button"
            className={estilos.atalho}
            aria-pressed={(a.data ?? hoje) === data}
            onClick={() => {
              onMudar(a.data);
              onFechar();
            }}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <label className={estilos.rotulo} htmlFor="seletor-outra-data">
        Outra data
      </label>
      <input
        id="seletor-outra-data"
        type="date"
        className={estilos.entrada}
        min={LIMITES.DATA_MIN}
        max={LIMITES.DATA_MAX}
        value={outra}
        onChange={(e) => setOutra(e.target.value)}
      />

      <div className={estilos.acoes}>
        <Botao
          variante="coral"
          tamanho="p"
          disabled={!valida}
          onClick={() => {
            if (!dataReferenciaValida(outra)) return;
            onMudar(outra);
            onFechar();
          }}
        >
          Usar esta data
        </Botao>
        <Botao variante="fantasma" tamanho="p" onClick={onFechar}>
          Cancelar
        </Botao>
      </div>
    </motion.div>
  );
}

/** Popover (lg) ou folha inferior (celular) com <dialog>: foco preso e Esc nativos. */
export function SeletorData({ aberto, data, hoje, onMudar, onFechar, ancora }: SeletorDataProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [posicao, setPosicao] = useState<{ top?: number; bottom?: number; left: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) {
      const a = ancora.current?.getBoundingClientRect();
      if (a) {
        const esquerda = Math.min(Math.max(12, a.left), Math.max(12, window.innerWidth - 360 - 12));
        // Âncora na metade de baixo da tela (compositor): o popover abre para cima.
        if (a.top > window.innerHeight / 2) setPosicao({ bottom: window.innerHeight - a.top + 10, left: esquerda });
        else setPosicao({ top: a.bottom + 10, left: esquerda });
      }
      d.showModal();
    } else if (!aberto && d.open) {
      d.close();
    }
  }, [aberto, ancora]);

  return (
    <dialog
      ref={ref}
      className={["papel", estilos.dialogo].join(" ")}
      style={posicao ? ({
              "--topo": posicao.top !== undefined ? `${posicao.top}px` : "auto",
              "--base": posicao.bottom !== undefined ? `${posicao.bottom}px` : "auto",
              "--esq": `${posicao.left}px`,
            } as CSSProperties) : undefined}
      aria-label="Escolher a data das regras"
      onClose={() => {
        onFechar();
        ancora.current?.focus();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      {aberto ? <Corpo data={data} hoje={hoje} onMudar={onMudar} onFechar={onFechar} /> : null}
    </dialog>
  );
}
