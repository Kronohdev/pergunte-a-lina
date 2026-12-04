"use client";

import { Fragment, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { NOMES_CURTOS_FAMILIA, familiaDoDocumentoId, type TermoGlossario } from "@/lib/contratos";
import { GLOSSARIO } from "@/lib/glossario";
import { rotaFonte } from "@/lib/ui/navegacao";
import estilos from "./TextoResposta.module.css";

/** Sem acento e em minúsculas, mantendo o mesmo tamanho (para os índices valerem no texto original). */
function normalizar(texto: string): string {
  let saida = "";
  for (const c of texto) {
    const n = c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    saida += n.length === 1 ? n : c.toLowerCase().length === 1 ? c.toLowerCase() : "_";
  }
  return saida;
}

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BUSCA = (() => {
  const mapa = new Map<string, TermoGlossario>();
  for (const t of GLOSSARIO) for (const v of t.variantes) mapa.set(normalizar(v), t);
  const alternativas = [...mapa.keys()].sort((a, b) => b.length - a.length).map(escaparRegex);
  const regex = alternativas.length ? new RegExp(`(?<![a-z0-9])(?:${alternativas.join("|")})(?![a-z0-9])`, "g") : null;
  return { mapa, regex };
})();

type Pedaco = { texto: string; termo?: TermoGlossario };
interface Parte {
  negrito: boolean;
  pedacos: Pedaco[];
}

/** Parte o texto em pedaços e marca só a 1ª ocorrência de cada termo, na ordem de leitura. */
function prepararParagrafos(texto: string): Parte[][][] {
  const usados = new Set<string>();
  return texto
    .trim()
    .split(/\n\s*\n/)
    .map((p) =>
      p.split("\n").map((linha) =>
        linha.split(/\*\*(.+?)\*\*/g).map((parte, i): Parte => {
          const pedacos: Pedaco[] = [];
          const { regex, mapa } = BUSCA;
          if (!regex) return { negrito: i % 2 === 1, pedacos: [{ texto: parte }] };
          const norm = normalizar(parte);
          regex.lastIndex = 0;
          let fim = 0;
          let m: RegExpExecArray | null;
          while ((m = regex.exec(norm)) !== null) {
            const termo = mapa.get(m[0]);
            if (!termo || usados.has(termo.termo)) continue;
            usados.add(termo.termo);
            if (m.index > fim) pedacos.push({ texto: parte.slice(fim, m.index) });
            pedacos.push({ texto: parte.slice(m.index, m.index + m[0].length), termo });
            fim = m.index + m[0].length;
          }
          if (fim < parte.length) pedacos.push({ texto: parte.slice(fim) });
          return { negrito: i % 2 === 1, pedacos };
        }),
      ),
    );
}

function nomeFonte(docId: string): string {
  return NOMES_CURTOS_FAMILIA[familiaDoDocumentoId(docId)] ?? docId;
}

/** Texto da resposta: negrito simples e termos do glossário com explicação curta ao tocar. */
export function TextoResposta({ texto }: { texto: string }) {
  const reduzir = useReducedMotion();
  const base = useId();
  const paragrafos = useMemo(() => prepararParagrafos(texto), [texto]);
  const [aberto, setAberto] = useState<string | null>(null);
  const botoes = useRef<Map<string, HTMLButtonElement>>(new Map());

  function fechar(devolverFoco: boolean) {
    const atual = aberto;
    setAberto(null);
    if (devolverFoco && atual) botoes.current.get(atual)?.focus();
  }

  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && aberto) {
      e.stopPropagation();
      fechar(true);
    }
  }

  function renderParte(parte: Parte, chave: number): ReactNode {
    const filhos = parte.pedacos.map((pd, k) => {
      if (!pd.termo) return <Fragment key={k}>{pd.texto}</Fragment>;
      const t = pd.termo;
      const idBalao = `${base}-${t.termo.replace(/\s+/g, "-")}`;
      return (
        <button
          key={k}
          type="button"
          ref={(el) => {
            if (el) botoes.current.set(t.termo, el);
            else botoes.current.delete(t.termo);
          }}
          className={estilos.termo}
          aria-expanded={aberto === t.termo}
          aria-controls={idBalao}
          onClick={() => setAberto((a) => (a === t.termo ? null : t.termo))}
        >
          {pd.texto}
        </button>
      );
    });
    return parte.negrito ? <b key={chave}>{filhos}</b> : <Fragment key={chave}>{filhos}</Fragment>;
  }

  return (
    <div className={estilos.texto} onKeyDown={aoTeclar}>
      {paragrafos.map((linhas, i) => {
        const doParagrafo = linhas
          .flat()
          .flatMap((pt) => pt.pedacos)
          .find((pd) => pd.termo && pd.termo.termo === aberto)?.termo;
        return (
          <Fragment key={i}>
            <p>
              {linhas.map((partes, j) => (
                <Fragment key={j}>
                  {j > 0 ? <br /> : null}
                  {partes.map((pt, k) => renderParte(pt, k))}
                </Fragment>
              ))}
            </p>
            <AnimatePresence initial={false}>
              {doParagrafo ? (
                <motion.div
                  key={doParagrafo.termo}
                  id={`${base}-${doParagrafo.termo.replace(/\s+/g, "-")}`}
                  role="note"
                  className={estilos.balao}
                  initial={reduzir ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.2 }}
                >
                  <p className={estilos.balaoTexto}>
                    <b>{doParagrafo.termo}:</b> {doParagrafo.explicacao}
                  </p>
                  <div className={estilos.balaoRodape}>
                    {doParagrafo.fonte ? (
                      <Link
                        className={estilos.balaoFonte}
                        href={rotaFonte({ documentoId: doParagrafo.fonte.documento_id, item: doParagrafo.fonte.numero_item })}
                        transitionTypes={["nav-frente"]}
                      >
                        Fonte: {nomeFonte(doParagrafo.fonte.documento_id)} · item {doParagrafo.fonte.numero_item}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <button type="button" className={estilos.balaoFechar} onClick={() => fechar(true)}>
                      Entendi
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Fragment>
        );
      })}
    </div>
  );
}
