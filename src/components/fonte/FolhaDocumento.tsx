"use client";

import { ViewTransition, useEffect, type ReactNode, type Ref } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Carimbo } from "@/components/ui/Carimbo";
import { MarcaTexto } from "@/components/ui/MarcaTexto";
import { MOLAS, ancoraItem, type AlvoFonte, type FaixaTexto, type ItemParseado } from "@/lib/contratos";
import { useArranjoFonte, type FaseFonte } from "./ArranjoFonte";
import estilos from "./FolhaDocumento.module.css";

interface Paragrafo {
  inicio: number;
  texto: string;
}

/** Parágrafos separados por linha em branco, guardando onde cada um começa no texto original. */
function paragrafos(texto: string): Paragrafo[] {
  const saida: Paragrafo[] = [];
  let cursor = 0;
  for (const m of texto.matchAll(/\n[ \t]*\n+/g)) {
    saida.push({ inicio: cursor, texto: texto.slice(cursor, m.index) });
    cursor = m.index + m[0].length;
  }
  saida.push({ inicio: cursor, texto: texto.slice(cursor) });
  return saida.filter((p) => p.texto.trim() !== "");
}

function trechos(p: Paragrafo, faixas: FaixaTexto[], marcar: boolean, animar: boolean): ReactNode[] {
  const fimP = p.inicio + p.texto.length;
  const dentro = faixas
    .map((f) => ({ inicio: Math.max(f.inicio, p.inicio) - p.inicio, fim: Math.min(f.fim, fimP) - p.inicio }))
    .filter((f) => f.fim > f.inicio)
    .sort((a, b) => a.inicio - b.inicio);
  if (dentro.length === 0) return [p.texto];
  const nos: ReactNode[] = [];
  let cursor = 0;
  dentro.forEach((f, i) => {
    const ini = Math.max(f.inicio, cursor);
    if (f.fim <= ini) return;
    if (ini > cursor) nos.push(p.texto.slice(cursor, ini));
    const pedaco = p.texto.slice(ini, f.fim);
    nos.push(
      marcar ? (
        <MarcaTexto key={i} animar={animar}>
          {pedaco}
        </MarcaTexto>
      ) : (
        pedaco
      ),
    );
    cursor = f.fim;
  });
  if (cursor < p.texto.length) nos.push(p.texto.slice(cursor));
  return nos;
}

function Texto({ texto, faixas, fase, reduzir }: { texto: string; faixas: FaixaTexto[] | null; fase: FaseFonte; reduzir: boolean }) {
  return (
    <>
      {paragrafos(texto).map((p) => (
        <p key={p.inicio} className={estilos.paragrafo}>
          {faixas && faixas.length > 0 ? trechos(p, faixas, fase >= 2, !reduzir) : p.texto}
        </p>
      ))}
    </>
  );
}

export function FolhaDocumento({
  documentoId,
  itens,
  alvo,
}: {
  documentoId: string;
  itens: ItemParseado[];
  alvo: AlvoFonte | null;
}) {
  const { alvoRef, fase, mudarFase } = useArranjoFonte();
  const reducaoPreferida = useReducedMotion();
  const reduzir = reducaoPreferida ?? false;
  const destacar = alvo?.existe === true;

  // Coreografia de chegada (brief 6.6-3). Todos os timers são limpos ao desmontar.
  useEffect(() => {
    if (!destacar) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const agendar = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    const irAoAlvo = () => {
      const el = alvoRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const topoUtil = 90;
      const visivel = r.top >= topoUtil && r.bottom <= window.innerHeight;
      if (!visivel) el.scrollIntoView({ block: "center", behavior: reduzir ? "auto" : "smooth" });
      el.focus({ preventScroll: true });
    };

    if (reduzir) {
      agendar(0, () => {
        irAoAlvo();
        mudarFase(4);
      });
    } else {
      agendar(400, irAoAlvo);
      agendar(600, () => mudarFase(1));
      agendar(800, () => mudarFase(2));
      agendar(1000, () => mudarFase(3));
      agendar(1500, () => mudarFase(4));
    }
    return () => timers.forEach(clearTimeout);
  }, [destacar, reduzir, alvoRef, mudarFase]);

  const temTrecho = alvo?.faixas != null && alvo.faixas.length > 0;
  const nomeTransicao = (numero: string) => `cit-${documentoId}-${numero.replaceAll(".", "-")}`;

  return (
    <article className={`papel ${estilos.folha}`} aria-label="Texto do documento">
      {alvo && !alvo.existe ? (
        <div className={`bloco cor-ceu ${estilos.aviso}`} role="status">
          O item {alvo.numero} não existe nesta versão. Veja os itens abaixo.
        </div>
      ) : null}

      {itens.map((item) => {
        const id = ancoraItem(item.numero);
        const idTitulo = `${id}-titulo`;
        const ehAlvo = destacar && alvo?.numero === item.numero;

        const numero = (
          <span className={`${estilos.numero} ${ehAlvo ? estilos.numeroAlvo : ""}`}>{item.numero}</span>
        );
        const corpo = (
          <div className={estilos.corpo}>
            <h2 id={idTitulo} className={estilos.titulo}>
              {item.titulo}
            </h2>
            <Texto texto={item.texto} faixas={ehAlvo ? alvo.faixas : null} fase={fase} reduzir={reduzir} />
          </div>
        );

        if (!ehAlvo) {
          return (
            <section key={item.numero} id={id} aria-labelledby={idTitulo} className={estilos.item}>
              {numero}
              {corpo}
            </section>
          );
        }

        return (
          <motion.section
            key={item.numero}
            id={id}
            aria-labelledby={idTitulo}
            ref={alvoRef as Ref<HTMLElement>}
            tabIndex={-1}
            className={`bloco cor-manteiga ${estilos.item} ${estilos.alvo}`}
            initial={{ scale: 0.98, opacity: 0.75 }}
            animate={fase >= 1 ? { scale: 1, opacity: 1 } : { scale: 0.98, opacity: 0.75 }}
            transition={reduzir ? { duration: 0 } : MOLAS.massa}
          >
            <ViewTransition name={nomeTransicao(item.numero)} share="morph" default="none">
              {numero}
            </ViewTransition>
            {corpo}
            {fase >= 4 ? (
              <span className={estilos.selo}>
                <Carimbo tipo="fonte" animar>
                  {temTrecho ? "Trecho conferido" : "Item citado"}
                </Carimbo>
              </span>
            ) : null}
          </motion.section>
        );
      })}
    </article>
  );
}
