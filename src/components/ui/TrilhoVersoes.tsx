"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MOLAS, dataPorExtenso, formatarDataBR, situacaoNaData, type DataISO, type SituacaoVersao } from "@/lib/contratos";
import estilos from "./TrilhoVersoes.module.css";

export interface VersaoTrilho {
  id: string;
  /** Ex.: "v2.0". */
  rotulo: string;
  inicio: DataISO;
  fim: DataISO | null;
  href?: string;
}

export interface RaiaTrilho {
  id: string;
  rotulo?: string;
  versoes: VersaoTrilho[];
}

export interface TrilhoVersoesProps {
  raias: RaiaTrilho[];
  inicioEscala: DataISO;
  fimEscala: DataISO;
  data: DataISO;
  /** Presente: o marcador vira um controle arrastável (input range acessível). */
  onMudarData?: (d: DataISO) => void;
  marcas?: { data: DataISO; rotulo: string }[];
  /** Landing: raia de 44 px e sem rótulos de raia. */
  compacto?: boolean;
  className?: string;
}

const MS_DIA = 86_400_000;

function dias(d: DataISO): number {
  const [a, m, di] = d.split("-").map(Number);
  return Date.UTC(a, m - 1, di) / MS_DIA;
}

function dataDeDias(n: number): DataISO {
  return new Date(n * MS_DIA).toISOString().slice(0, 10);
}

const TEXTO_SITUACAO: Record<SituacaoVersao, string> = {
  vigente: "vigente em",
  antiga: "já substituída em",
  futura: "ainda não vigente em",
};

const CLASSE_SITUACAO: Record<SituacaoVersao, string> = {
  vigente: ["peca", "cor-manteiga", estilos.vigente].join(" "),
  antiga: estilos.antiga,
  futura: estilos.futura,
};

/**
 * Régua de versões. Com `onMudarData`, um input range cobre o eixo (as pílulas com `href`
 * ficam acima dele para continuar clicáveis).
 */
export function TrilhoVersoes({
  raias,
  inicioEscala,
  fimEscala,
  data,
  onMudarData,
  marcas = [],
  compacto = false,
  className,
}: TrilhoVersoesProps) {
  const reduzir = useReducedMotion();
  const base = dias(inicioEscala);
  const total = Math.max(1, dias(fimEscala) - base);
  const temRotulos = raias.some((r) => r.rotulo);

  const indice = dias(data) - base;
  const fora = indice < 0 || indice > total;
  const fracao = Math.min(1, Math.max(0, indice / total));
  const indiceRange = Math.min(total, Math.max(0, Math.round(indice)));
  const marcadorNaDireita = fracao > 0.72;

  const mudar = (n: number) => {
    const novo = Math.min(total, Math.max(0, n));
    onMudarData?.(dataDeDias(base + novo));
  };

  const variaveis = {
    "--altura-raia": compacto ? "44px" : "52px",
    "--altura-pilula": compacto ? "30px" : "36px",
    "--seixo": compacto ? "28px" : "34px",
  } as CSSProperties;

  return (
    <div
      className={[estilos.trilho, compacto ? estilos.compacto : "", className].filter(Boolean).join(" ")}
      style={variaveis}
    >
      {temRotulos && !compacto ? (
        <div className={estilos.colunaRotulos} aria-hidden="false">
          <div className={estilos.cabecaRotulos} />
          {raias.map((r) => (
            <div key={r.id} className={estilos.rotuloRaia}>{r.rotulo}</div>
          ))}
        </div>
      ) : null}

      <div className={estilos.eixo}>
        {onMudarData ? (
          <input
            className={estilos.controle}
            type="range"
            min={0}
            max={total}
            step={1}
            value={indiceRange}
            aria-label="Data das regras"
            aria-valuetext={dataPorExtenso(data)}
            onChange={(e) => mudar(Number(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "PageUp") {
                e.preventDefault();
                mudar(indiceRange + 30);
              } else if (e.key === "PageDown") {
                e.preventDefault();
                mudar(indiceRange - 30);
              }
            }}
          />
        ) : null}

        <motion.div
          className={estilos.marcador}
          initial={false}
          animate={{ x: `${fracao * 100}%` }}
          transition={reduzir ? { duration: 0 } : MOLAS.suave}
          aria-hidden="true"
        >
          <span className={estilos.linhaMarcador} />
          <span className={["peca", "cor-coral", estilos.seixo].join(" ")} />
          <span className={[estilos.etiqueta, marcadorNaDireita ? estilos.etiquetaEsquerda : ""].filter(Boolean).join(" ")}>
            {fora ? "fora da linha do tempo" : formatarDataBR(data)}
          </span>
        </motion.div>

        <div className={estilos.raias}>
          {raias.map((raia) => (
            <div key={raia.id} className={estilos.raia}>
              {raia.versoes.map((v) => {
                const ini = dias(v.inicio) - base;
                const fim = (v.fim === null ? dias(fimEscala) + 1 : dias(v.fim) + 1) - base;
                const esq = Math.max(0, ini);
                const dir = Math.min(total, fim);
                if (dir <= esq) return null;
                const situacao = situacaoNaData({ vigencia_inicio: v.inicio, vigencia_fim: v.fim }, data);
                const posicao: CSSProperties = {
                  left: `${(esq / total) * 100}%`,
                  width: `${((dir - esq) / total) * 100}%`,
                };
                const descricao = `${TEXTO_SITUACAO[situacao]} ${dataPorExtenso(data)}`;
                const visual = (
                  <motion.span
                    key={situacao}
                    className={[estilos.visual, CLASSE_SITUACAO[situacao]].join(" ")}
                    initial={reduzir ? false : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    <span className={estilos.rotuloVersao}>{v.rotulo}</span>
                  </motion.span>
                );
                if (v.href) {
                  return (
                    <Link
                      key={v.id}
                      href={v.href}
                      className={[estilos.pilula, estilos.link].join(" ")}
                      style={posicao}
                      aria-label={`Versão ${v.rotulo.replace(/^v/i, "")}, ${descricao}`}
                    >
                      {visual}
                    </Link>
                  );
                }
                return (
                  <div key={v.id} className={estilos.pilula} style={posicao}>
                    {visual}
                    <span className="visualmente-oculto">, {descricao}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {marcas.length > 0 ? (
          <div className={estilos.marcas} aria-hidden="true">
            {marcas.map((m) => {
              const f = (dias(m.data) - base) / total;
              if (f < 0 || f > 1) return null;
              const ancora = f < 0.05 ? estilos.marcaInicio : f > 0.95 ? estilos.marcaFim : "";
              return (
                <span key={`${m.data}-${m.rotulo}`} className={[estilos.marca, ancora].filter(Boolean).join(" ")} style={{ left: `${f * 100}%` }}>
                  {m.rotulo}
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
