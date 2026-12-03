"use client";

import { useEffect, useId, useState, useSyncExternalStore, type RefObject } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE } from "@/lib/contratos";

export interface FioCitacaoProps {
  deRef: RefObject<HTMLElement | null>;
  paraRef: RefObject<HTMLElement | null>;
  containerRef: RefObject<HTMLElement | null>;
  ativo: boolean;
  animar?: boolean;
  /** Muda a cada nova citação: recalcula e (com `animar`) redesenha o fio. */
  chave?: string | number;
}

interface Geometria {
  largura: number;
  altura: number;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const CONSULTA = "(min-width: 1024px)";

function assinar(aviso: () => void) {
  const m = window.matchMedia(CONSULTA);
  m.addEventListener("change", aviso);
  return () => m.removeEventListener("change", aviso);
}
const lerTela = () => window.matchMedia(CONSULTA).matches;
const lerServidor = () => false;

/**
 * Fio tracejado que liga a citação ao item destacado no documento (só em telas >= 1024 px).
 * O SVG é renderizado dentro do contêiner, que PRECISA ter `position: relative`
 * (as coordenadas são relativas a ele). Retorna `null` fora dessa condição.
 */
export function FioCitacao({ deRef, paraRef, containerRef, ativo, animar = false, chave }: FioCitacaoProps) {
  const reduzir = useReducedMotion();
  const larga = useSyncExternalStore(assinar, lerTela, lerServidor);
  const [geo, setGeo] = useState<Geometria | null>(null);
  const idMascara = useId();
  const deveDesenhar = ativo && larga;

  useEffect(() => {
    if (!deveDesenhar) return;
    let quadro = 0;

    const calcular = () => {
      quadro = 0;
      const c = containerRef.current;
      const de = deRef.current;
      const para = paraRef.current;
      if (!c || !de || !para) {
        setGeo(null);
        return;
      }
      const C = c.getBoundingClientRect();
      const A = de.getBoundingClientRect();
      const B = para.getBoundingClientRect();
      let x1: number, y1: number, x2: number, y2: number, d: string;
      if (B.left >= A.right) {
        x1 = A.right - C.left;
        y1 = A.top + A.height / 2 - C.top;
        x2 = B.left - C.left;
        y2 = B.top + B.height / 2 - C.top;
        const mx = (x1 + x2) / 2;
        d = `M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
      } else {
        x1 = A.left + A.width / 2 - C.left;
        y1 = A.bottom - C.top;
        x2 = B.left + B.width / 2 - C.left;
        y2 = B.top - C.top;
        const my = (y1 + y2) / 2;
        d = `M${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
      }
      setGeo({ largura: C.width, altura: C.height, d, x1, y1, x2, y2 });
    };

    const agendar = () => {
      if (quadro) return;
      quadro = requestAnimationFrame(calcular);
    };

    agendar();
    window.addEventListener("resize", agendar);
    window.addEventListener("scroll", agendar, { passive: true });
    const observador = new ResizeObserver(agendar);
    for (const r of [containerRef, deRef, paraRef]) {
      if (r.current) observador.observe(r.current);
    }
    document.fonts?.ready.then(agendar);

    return () => {
      if (quadro) cancelAnimationFrame(quadro);
      window.removeEventListener("resize", agendar);
      window.removeEventListener("scroll", agendar);
      observador.disconnect();
    };
  }, [deveDesenhar, deRef, paraRef, containerRef, chave]);

  if (!deveDesenhar || !geo) return null;

  const animado = animar && !reduzir;
  const idM = `fio-mascara-${idMascara.replace(/:/g, "")}`;

  return (
    <svg
      aria-hidden="true"
      width={geo.largura}
      height={geo.altura}
      style={{
        position: "absolute",
        inset: 0,
        width: geo.largura,
        height: geo.altura,
        pointerEvents: "none",
        zIndex: "var(--z-fio)",
        overflow: "visible",
      }}
    >
      <defs>
        <mask id={idM} maskUnits="userSpaceOnUse" x={-20} y={-20} width={geo.largura + 40} height={geo.altura + 40}>
          <motion.path
            key={`m-${chave ?? ""}`}
            d={geo.d}
            fill="none"
            stroke="#fff"
            strokeWidth={8}
            initial={animado ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={animado ? { duration: 0.7, ease: EASE.saida } : { duration: 0 }}
          />
        </mask>
      </defs>
      <path
        d={geo.d}
        fill="none"
        stroke="var(--coral-tinta)"
        strokeWidth={2.5}
        strokeDasharray="6 6"
        strokeLinecap="round"
        mask={`url(#${idM})`}
      />
      {[
        [geo.x1, geo.y1],
        [geo.x2, geo.y2],
      ].map(([x, y], i) => (
        <motion.circle
          key={`${i}-${chave ?? ""}`}
          cx={x}
          cy={y}
          r={3}
          fill="var(--coral)"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={animado ? { scale: 0 } : false}
          animate={{ scale: 1 }}
          transition={animado ? { duration: 0.3, delay: i === 0 ? 0 : 0.5, ease: EASE.saida } : { duration: 0 }}
        />
      ))}
    </svg>
  );
}
