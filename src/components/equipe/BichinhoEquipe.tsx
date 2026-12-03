import { useId } from "react";
import type { MembroEquipe } from "@/lib/contratos";
import estilos from "./BichinhoEquipe.module.css";

export type EstadoBichinho = "esperando" | "trabalhando" | "feito" | "falhou";

export interface BichinhoEquipeProps {
  membro: MembroEquipe;
  estado: EstadoBichinho;
  /** Largura do desenho em px. Padrão 64. */
  tamanho?: number;
  className?: string;
}

/** Corpo em forma de seixo; cada personagem tem um detalhe no topo e no corpo. */
const CORPO = "M32 8 C47 7 58 19 58 34 C58 48 48 57 32 57 C16 57 6 48 6 34 C6 19 17 9 32 8 Z";

function Topo({ acessorio }: { acessorio: MembroEquipe["acessorio"] }) {
  switch (acessorio) {
    case "escudo":
      // orelhinhas arredondadas
      return (
        <g>
          <circle cx="15" cy="14" r="6" className={estilos.massa} />
          <circle cx="49" cy="14" r="6" className={estilos.massa} />
          <circle cx="15" cy="14" r="2.8" className={estilos.dentro} />
          <circle cx="49" cy="14" r="2.8" className={estilos.dentro} />
        </g>
      );
    case "calendario":
      // brotinho
      return (
        <g>
          <path d="M32 10 C32 5 31 3 29 1" className={estilos.caule} />
          <ellipse cx="25" cy="3.5" rx="5" ry="2.8" transform="rotate(-25 25 3.5)" className={estilos.folhinha} />
          <ellipse cx="36" cy="3" rx="5" ry="2.8" transform="rotate(25 36 3)" className={estilos.folhinha} />
        </g>
      );
    case "lupa":
      // tufo
      return (
        <g>
          <path d="M28 10 C26 4 29 2 31 6 C32 1 36 2 35 8 C38 5 40 8 37 11 Z" className={estilos.massa} />
        </g>
      );
    case "lapis":
      // coque
      return (
        <g>
          <circle cx="32" cy="8" r="7" className={estilos.massa} />
          <path d="M26 11 Q32 15 38 11" className={estilos.risco} />
        </g>
      );
    case "carimbo":
      // topete de lado
      return (
        <g>
          <path d="M22 12 C20 4 30 1 38 5 C34 5 31 7 30 11 Z" className={estilos.massa} />
        </g>
      );
  }
}

function Acessorio({ acessorio }: { acessorio: MembroEquipe["acessorio"] }) {
  switch (acessorio) {
    case "escudo":
      return (
        <g className={estilos.escudo}>
          <path d="M47 34 L58 37.5 V46 C58 52 53 56 47 59 C41 56 36 52 36 46 V37.5 Z" fill="#0f5f6b" stroke="#073a43" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M47 38.5 L54 41 V46 C54 49.5 51 52.5 47 54.5 Z" fill="#2b7681" opacity="0.7" />
          <path d="M47 42 l1.7 3.4 3.7.5 -2.7 2.6 .7 3.7 -3.4-1.8 -3.4 1.8 .7-3.7 -2.7-2.6 3.7-.5 Z" fill="#ffd45c" stroke="#e3a522" strokeWidth=".6" strokeLinejoin="round" />
          <ellipse cx="41.5" cy="39.5" rx="2.2" ry="1.1" transform="rotate(-30 41.5 39.5)" fill="#fff" opacity=".6" />
          <path className={estilos.brilho} d="M54 33 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1-2.4 -2.4-1 2.4-1 Z" fill="#fff" />
        </g>
      );
    case "calendario":
      return (
        <g className={estilos.calendario}>
          <rect x="35" y="35" width="23" height="22" rx="4.5" fill="#fffcf5" stroke="#38ae85" strokeWidth="1.6" />
          <path d="M35 40.5 V39.5 a4.5 4.5 0 0 1 4.5-4.5 H53.5 a4.5 4.5 0 0 1 4.5 4.5 V40.5 Z" fill="#ff7a4d" stroke="#d9502a" strokeWidth="1.2" />
          <circle cx="40" cy="35" r="1.5" fill="#fff6e3" stroke="#d9502a" strokeWidth=".8" />
          <circle cx="53" cy="35" r="1.5" fill="#fff6e3" stroke="#d9502a" strokeWidth=".8" />
          <g className={estilos.folha}>
            <rect x="37.5" y="43" width="18" height="12" rx="2" fill="#fffcf5" />
            <path d="M40 47.5 h5 M40 51 h9 M48 47.5 h4" stroke="#8aa0a5" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        </g>
      );
    case "lupa":
      return (
        <g className={estilos.lupa}>
          <path d="M50.5 47.5 L58 56" stroke="#5a3510" strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="44" cy="41" r="9" fill="#ddf3f2" fillOpacity=".78" stroke="#0f5f6b" strokeWidth="3" />
          <path d="M38.5 38 a6 6 0 0 1 4-3.4" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
    case "lapis":
      return (
        <g className={estilos.lapis}>
          <g transform="rotate(38 46 46)">
            <rect x="42.5" y="26" width="7" height="25" rx="1.6" fill="#ffd45c" stroke="#e3a522" strokeWidth="1.2" />
            <rect x="42.5" y="26" width="7" height="4.5" rx="1.6" fill="#ffb08f" stroke="#d9502a" strokeWidth="1" />
            <path d="M42.5 51 L46 59 L49.5 51 Z" fill="#ffefb0" stroke="#e3a522" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M44.6 56 L46 59 L47.4 56 Z" fill="#1c2a30" />
            <path d="M44.6 31 V49" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </g>
      );
    case "carimbo":
      return (
        <g className={estilos.carimbo}>
          <rect x="34" y="53" width="24" height="5" rx="2.2" fill="#ffefb0" stroke="#e3a522" strokeWidth="1.3" />
          <rect x="37" y="46" width="18" height="8" rx="2" fill="#ff7a4d" stroke="#d9502a" strokeWidth="1.3" />
          <path d="M43 46 C43 40 49 40 49 46" fill="#ff7a4d" stroke="#d9502a" strokeWidth="1.3" />
          <ellipse cx="46" cy="36.5" rx="5.5" ry="4.8" fill="#ffb08f" stroke="#d9502a" strokeWidth="1.3" />
          <ellipse cx="44.5" cy="35" rx="2" ry="1.2" fill="#fff" opacity=".65" />
        </g>
      );
  }
}

/**
 * Bichinho de massinha da equipe da Lina (desenho original em SVG).
 * A cor vem de uma classe "cor-*" (massa.css); o movimento é só CSS e para com prefers-reduced-motion.
 */
export function BichinhoEquipe({ membro, estado, tamanho = 64, className }: BichinhoEquipeProps) {
  const uid = useId().replace(/:/g, "");
  const gCorpo = `corpo-${uid}`;
  const gBrilho = `brilho-${uid}`;
  const sorri = estado === "feito" || estado === "trabalhando";

  return (
    <svg
      viewBox="0 0 64 64"
      width={tamanho}
      height={tamanho}
      aria-hidden="true"
      focusable="false"
      className={[estilos.bichinho, `cor-${membro.cor}`, estilos[estado], membro.cor === "petroleo" ? estilos.escuro : "", className].filter(Boolean).join(" ")}
    >
      <defs>
        <radialGradient id={gCorpo} cx="32%" cy="24%" r="85%">
          <stop offset="0%" stopColor="var(--hi)" />
          <stop offset="48%" stopColor="var(--c)" />
          <stop offset="100%" stopColor="var(--fim)" />
        </radialGradient>
        <radialGradient id={gBrilho} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".85" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="32" cy="59.5" rx="20" ry="3" className={estilos.sombraChao} />

      <g className={estilos.todo}>
        <g style={{ fill: `url(#${gCorpo})` }} className={estilos.topo}>
          <Topo acessorio={membro.acessorio} />
        </g>
        <path d={CORPO} fill={`url(#${gCorpo})`} className={estilos.corpo} />
        <path d="M10 41 C13 51 22 55 32 55" className={estilos.dobra} />
        <ellipse cx="22" cy="17.5" rx="9" ry="4.2" transform="rotate(-18 22 17.5)" fill={`url(#${gBrilho})`} />

        <g className={estilos.rosto}>
          <ellipse cx="17.5" cy="37" rx="4" ry="2.6" className={estilos.bochecha} />
          <ellipse cx="41.5" cy="37" rx="4" ry="2.6" className={estilos.bochecha} />
          <g className={estilos.olhos}>
            <ellipse cx="23" cy="30" rx="3.1" ry="4" className={estilos.olho} />
            <ellipse cx="38" cy="30" rx="3.1" ry="4" className={estilos.olho} />
            <circle cx="24.1" cy="28.4" r="1.15" className={estilos.brilhoOlho} />
            <circle cx="39.1" cy="28.4" r="1.15" className={estilos.brilhoOlho} />
          </g>
          {estado === "falhou" ? (
            <path d="M25 40.5 Q30.5 38.5 36 40.5" className={estilos.boca} />
          ) : sorri ? (
            <path d="M25 38 Q30.5 44.5 36 38" className={estilos.boca} />
          ) : (
            <path d="M26.5 39.5 Q30.5 42 34.5 39.5" className={estilos.boca} />
          )}
        </g>

        <g className={estilos.acessorio}>
          <Acessorio acessorio={membro.acessorio} />
        </g>
      </g>

      {estado === "feito" ? (
        <g className={estilos.selo}>
          <circle cx="53" cy="12" r="7.5" fill="#0f5f6b" stroke="#fffcf5" strokeWidth="2" />
          <path d="M49.2 12.3 l2.7 2.8 5-5.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : null}
      {estado === "falhou" ? (
        <g className={estilos.selo}>
          <circle cx="53" cy="12" r="7.5" fill="#6b5a4a" stroke="#fffcf5" strokeWidth="2" />
          <path d="M53 8.2 v4.8 M53 15.4 v.2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}
    </svg>
  );
}
