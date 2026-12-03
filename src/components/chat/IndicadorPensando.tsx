"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DURACOES, EQUIPE_LINA, MOLAS, type IdPassoEquipe } from "@/lib/contratos";
import { Lina } from "@/components/lina/Lina";
import { BichinhoEquipe, type EstadoBichinho } from "@/components/equipe/BichinhoEquipe";
import { formatarDuracao } from "@/components/equipe/tempo";
import estilos from "./IndicadorPensando.module.css";

/** Estado ao vivo de um passo: só muda quando o servidor manda o evento real. */
export interface PassoVivo {
  estado: EstadoBichinho;
  duracao_ms?: number;
  detalhe?: string | null;
}

export type PassosVivos = Record<IdPassoEquipe, PassoVivo>;

export function passosIniciais(): PassosVivos {
  return Object.fromEntries(EQUIPE_LINA.map((m) => [m.id, { estado: "esperando" }])) as PassosVivos;
}

export interface IndicadorPensandoProps {
  passos: PassosVivos;
  demorando: boolean;
}

const FRASES: Record<IdPassoEquipe, string> = {
  guarda: "Tito está conferindo se a pergunta é segura…",
  calendario: "Dora está escolhendo a versão que vale na data…",
  busca: "Caco está procurando nos documentos…",
  redatora: "Nina está escrevendo a resposta…",
  conferente: "Zeca está conferindo cada citação…",
};

/** Texto curto do passo atual, também usado no anúncio para leitor de tela. */
export function frasePasso(id: IdPassoEquipe): string {
  return FRASES[id];
}

const FRASES_ESPERA = [
  "Ela só escreve com base nos trechos que o Caco encontrou.",
  "Depois, o Zeca confere cada citação no documento.",
  "Estou aguardando a Nina terminar de escrever.",
];

/** Índice do personagem com o bastão: o último trabalhando, senão o primeiro que falta. */
export function indiceAtivo(passos: PassosVivos): number {
  let ativo = -1;
  EQUIPE_LINA.forEach((m, i) => {
    if (passos[m.id].estado === "trabalhando") ativo = i;
  });
  if (ativo >= 0) return ativo;
  const falta = EQUIPE_LINA.findIndex((m) => passos[m.id].estado === "esperando");
  return falta >= 0 ? falta : EQUIPE_LINA.length - 1;
}

export function todosFeitos(passos: PassosVivos): boolean {
  return EQUIPE_LINA.every((m) => passos[m.id].estado === "feito" || passos[m.id].estado === "falhou");
}

/** Frases de espera: trocam a cada ~4 s enquanto a redatora trabalha. Só texto, sem promessa. */
function useFraseEspera(ativa: boolean, demorando: boolean): string | null {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ativa) return;
    const id = setInterval(() => setN((v) => v + 1), 4000);
    return () => {
      clearInterval(id);
      setN(0);
    };
  }, [ativa]);
  if (!ativa || n === 0) return null;
  const lista = demorando ? [...FRASES_ESPERA, "Está demorando um pouco mais que o normal…"] : FRASES_ESPERA;
  return lista[(n - 1) % lista.length];
}

/**
 * "Pensando": a Lina passa a pergunta para a equipe. Um bastão viaja até quem está trabalhando;
 * cada bichinho só vira "feito" quando chega o evento real "terminou" do servidor.
 */
export function IndicadorPensando({ passos, demorando }: IndicadorPensandoProps) {
  const reduzir = useReducedMotion();
  const fim = todosFeitos(passos);
  const ativo = indiceAtivo(passos);
  const membroAtivo = EQUIPE_LINA[ativo];
  const redatoraTrabalhando = passos.redatora.estado === "trabalhando";
  const espera = useFraseEspera(redatoraTrabalhando, demorando);
  const frase = fim ? "Pronto, vou mostrar." : (espera ?? FRASES[membroAtivo.id]);

  return (
    <motion.div
      className={["papel", estilos.cartao].join(" ")}
      style={{ transformOrigin: "0% 0%" }}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 20, scaleX: 0.95, scaleY: 0.85 }}
      animate={reduzir ? { opacity: 1 } : { opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
      transition={reduzir ? { duration: DURACOES.media } : { ...MOLAS.massa, delay: 0.1 }}
    >
      <div className={estilos.topo}>
        <Lina pose="pensando" altura={64} animacao="balancar" className={estilos.lina} />
        <div className={estilos.fala}>
          <span className={estilos.chamada}>A Lina passou sua pergunta para a equipe</span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={frase}
              className={estilos.frase}
              initial={{ opacity: 0, y: reduzir ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduzir ? 0 : -6 }}
              transition={{ duration: 0.18 }}
            >
              {frase}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <div className={estilos.equipe} aria-hidden="true">
        {reduzir ? null : (
          <div className={estilos.pista}>
            <motion.span
              className={["bolinha-dado", "cor-coral", estilos.bastao].join(" ")}
              initial={false}
              animate={{ left: `${ativo * 20 + 10}%`, opacity: fim ? 0 : 1, scale: fim ? 0.4 : 1 }}
              transition={{ type: "spring", stiffness: 170, damping: 17 }}
            />
          </div>
        )}
        <ol className={estilos.fila}>
          {EQUIPE_LINA.map((m, i) => {
            const p = passos[m.id];
            const naVez = !fim && i === ativo;
            return (
              <li key={m.id} className={[estilos.membro, naVez ? estilos.naVez : ""].filter(Boolean).join(" ")}>
                <BichinhoEquipe membro={m} estado={p.estado} tamanho={52} className={estilos.bicho} />
                <span className={estilos.nome}>{m.nome}</span>
                <span className={estilos.tempo}>
                  {p.estado === "feito" && p.duracao_ms !== undefined ? formatarDuracao(p.duracao_ms) : "\u00a0"}
                </span>
                {m.usa_ia ? <span className={estilos.ia}>usa IA</span> : null}
              </li>
            );
          })}
        </ol>
      </div>
    </motion.div>
  );
}
