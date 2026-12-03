"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, stagger, useAnimate, useScroll, useTransform, type AnimationOptions, type DOMKeyframesDefinition } from "motion/react";
import {
  CHAVES_SESSAO,
  DURACOES,
  EASE,
  MOLAS,
  formatarDataBR,
  type DataISO,
  type PoseLina,
} from "@/lib/contratos";
import { ROTA_ENTRAR_ASSESSOR } from "@/lib/ui/navegacao";
import { Botao } from "@/components/ui/Botao";
import { Carimbo } from "@/components/ui/Carimbo";
import { Icone } from "@/components/ui/Icone";
import { Lina, type AnimacaoLina } from "@/components/lina/Lina";
import estilos from "./Capa.module.css";

const TEXTO_PERGUNTA = "Posso pedir resgate com 20 dias?";
const MS_POR_LETRA = 28;

const sel = (nome: string) => `[data-cena="${nome}"]`;

/** Estado inicial de cada elemento animado (tabela 6.2 do brief). */
const INICIAL = {
  "palavra-1": { y: "105%" },
  "palavra-2": { y: "105%" },
  "palavra-3": { y: "105%" },
  lina: { y: 40, scaleX: 1.06, scaleY: 0.86, opacity: 0 },
  fio: { scaleX: 0 },
  lide: { opacity: 0, y: 10 },
  "botao-1": { opacity: 0, y: 24, scaleX: 0.94, scaleY: 0.86 },
  "botao-2": { opacity: 0, y: 24, scaleX: 0.94, scaleY: 0.86 },
  "botao-3": { opacity: 0, y: 24, scaleX: 0.94, scaleY: 0.86 },
  bolha: { opacity: 0, y: 24, scaleX: 0.94, scaleY: 0.8 },
  resposta: { opacity: 0, y: 24, scaleX: 0.94, scaleY: 0.8 },
  prova: { opacity: 0 },
  ponto: { scale: 0 },
} as const;

const REPOUSO = { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1 } as const;
const CENA_DO_FILME = ["bolha", "resposta"] as const;

export interface CapaProps {
  hoje: DataISO;
  prova: { acertos: number; total: number } | null;
}

function Pontos({ acertos, total }: { acertos: number; total: number }) {
  const erros = Math.max(0, total - acertos);
  const coral = erros === 0 ? 0 : Math.max(1, Math.round((9 * erros) / total));
  return (
    <span className={estilos.pontos} aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i
          key={i}
          data-cena="ponto"
          className={`bolinha-dado ${i >= 9 - coral ? "cor-coral" : "cor-menta"} ${estilos.ponto} ${estilos.cena}`}
        />
      ))}
    </span>
  );
}

export function Capa({ hoje, prova }: CapaProps) {
  const [escopo, animar] = useAnimate<HTMLElement>();
  const [texto, setTexto] = useState(TEXTO_PERGUNTA);
  const tocar = useRef<boolean | null>(null);
  const temporizadores = useRef<number[]>([]);
  const intervalos = useRef<number[]>([]);
  const controles = useRef<{ stop: () => void }[]>([]);
  const filmeTemporizadores = useRef<number[]>([]);
  const filmeIntervalos = useRef<number[]>([]);
  const filmeControles = useRef<{ stop: () => void }[]>([]);

  const [pose, setPose] = useState<PoseLina>("ola");
  const [ociosa, setOciosa] = useState<AnimacaoLina>("flutuar");

  const { scrollY } = useScroll({ target: escopo, offset: ["start start", "end start"] });
  const yTitulo = useTransform(scrollY, [0, 600], [0, -60]);
  const yPalco = useTransform(scrollY, [0, 600], [0, -30]);

  const parar = useCallback(() => {
    temporizadores.current.forEach((id) => window.clearTimeout(id));
    intervalos.current.forEach((id) => window.clearInterval(id));
    controles.current.forEach((c) => c.stop());
    temporizadores.current = [];
    intervalos.current = [];
    controles.current = [];
  }, []);

  const pararFilme = useCallback(() => {
    filmeTemporizadores.current.forEach((id) => window.clearTimeout(id));
    filmeIntervalos.current.forEach((id) => window.clearInterval(id));
    filmeControles.current.forEach((c) => c.stop());
    filmeTemporizadores.current = [];
    filmeIntervalos.current = [];
    filmeControles.current = [];
  }, []);

  /** Mini-filme da pergunta: `deslocamento` desconta segundos de todos os tempos (replay = 1). */
  const rodarFilme = useCallback(
    (deslocamento: number) => {
      const t = (s: number) => Math.max(0, s - deslocamento);
      const mover = (nome: string, destino: DOMKeyframesDefinition, opcoes: AnimationOptions) => {
        filmeControles.current.push(animar(sel(nome), destino, opcoes));
      };
      const em = (fn: () => void, s: number) => {
        filmeTemporizadores.current.push(window.setTimeout(fn, t(s) * 1000));
      };

      mover("bolha", REPOUSO, { ...MOLAS.massa, delay: t(1.0) });
      em(() => {
        let i = 0;
        setTexto("");
        const id = window.setInterval(() => {
          i += 1;
          setTexto(TEXTO_PERGUNTA.slice(0, i));
          if (i >= TEXTO_PERGUNTA.length) window.clearInterval(id);
        }, MS_POR_LETRA);
        filmeIntervalos.current.push(id);
      }, 1.0);
      em(() => setPose("pensando"), 1.2);
      em(() => setPose("explicando"), 2.2);
      mover("resposta", REPOUSO, { ...MOLAS.massa, delay: t(2.3) });
      em(() => setPose("ola"), 6.0);
    },
    [animar],
  );

  const rodarAbertura = useCallback(() => {
    const mover = (nome: string, destino: DOMKeyframesDefinition, opcoes: AnimationOptions) => {
      if (!escopo.current?.querySelector(sel(nome))) return; // ex.: prova social ausente
      controles.current.push(animar(sel(nome), destino, opcoes));
    };
    const palavra = { duration: DURACOES.cinema, ease: EASE.saida };
    mover("palavra-1", { y: 0 }, { ...palavra, delay: 0 });
    mover("palavra-2", { y: 0 }, { ...palavra, delay: 0.12 });
    mover("palavra-3", { y: 0 }, { ...palavra, delay: 0.2 });
    mover("lina", REPOUSO, { ...MOLAS.pose, delay: 0.15 });
    mover("fio", { scaleX: 1 }, { duration: 0.7, ease: EASE.saida, delay: 0.35 });
    mover("lide", { opacity: 1, y: 0 }, { duration: 0.6, ease: "easeOut", delay: 0.45 });
    mover("botao-1", REPOUSO, { ...MOLAS.massa, delay: 0.6 });
    mover("botao-2", REPOUSO, { ...MOLAS.massa, delay: 0.68 });
    mover("botao-3", REPOUSO, { ...MOLAS.massa, delay: 0.76 });
    mover("prova", { opacity: 1 }, { duration: 0.6, ease: "easeOut", delay: 2.9 });
    mover("ponto", { scale: 1 }, { ...MOLAS.massa, delay: stagger(0.03, { startDelay: 2.9 }) });
    rodarFilme(0);
    temporizadores.current.push(window.setTimeout(() => setOciosa("flutuar"), 3400));
  }, [animar, escopo, rodarFilme]);

  useEffect(() => {
    if (tocar.current === null) tocar.current = document.documentElement.dataset.abertura === "tocar";
    let cancelado = false;

    if (tocar.current) {
      const iniciais = Object.entries(INICIAL)
        .filter(([nome]) => escopo.current?.querySelector(sel(nome)))
        .map(([nome, estado]) => animar(sel(nome), estado, { duration: 0 }));
      void Promise.all(iniciais).then(() => {
        if (cancelado) return;
        delete document.documentElement.dataset.abertura;
        try {
          sessionStorage.setItem(CHAVES_SESSAO.abertura, "1");
        } catch {
          // sessionStorage indisponível: a abertura só toca de novo na próxima visita
        }
        setTexto("");
        setOciosa("nenhuma");
        rodarAbertura();
      });
    }

    return () => {
      cancelado = true;
      parar();
      pararFilme();
    };
  }, [animar, escopo, rodarAbertura, parar, pararFilme]);

  const reverCena = () => {
    pararFilme();
    setPose("ola");
    setTexto("");
    for (const nome of CENA_DO_FILME) animar(sel(nome), INICIAL[nome], { duration: 0 });
    rodarFilme(1);
  };

  return (
    <section ref={escopo} className={estilos.capa} aria-label="Apresentação">
      <div className="envelope">
        <div className={estilos.grade}>
          <div className={estilos.texto}>
            <p className={`sobrelinha ${estilos.edicao}`}>
              <span>Compliance em português</span>
              <span aria-hidden="true">·</span>
              <span>Regras de {formatarDataBR(hoje)}</span>
            </p>

            <motion.div className={`${estilos.titulo} ${estilos.paralaxe}`} style={{ y: yTitulo }}>
              <h1 className="display display-capa display--petroleo">
                <span className={estilos.linha}>
                  <span data-cena="palavra-1" className={`${estilos.palavra} ${estilos.cena}`}>
                    Pergunte
                  </span>
                </span>
                <span className={`${estilos.linha} ${estilos.linha2}`}>
                  <span data-cena="palavra-2" className={`${estilos.palavra} ${estilos.cena}`}>
                    à
                  </span>{" "}
                  <span data-cena="palavra-3" className={`${estilos.palavra} ${estilos.cena}`}>
                    <em>Lina</em>
                    <span className={estilos.ponto2}>.</span>
                  </span>
                </span>
              </h1>
            </motion.div>

            <div data-cena="fio" className={`fio-grosso ${estilos.fio} ${estilos.cena}`} aria-hidden="true" />

            <p data-cena="lide" className={`lide ${estilos.lide} ${estilos.cena}`}>
              Tire dúvidas sobre as regras de um investimento <b>fictício</b>. Cada resposta mostra o{" "}
              <b>trecho exato</b> do documento.
            </p>

            <div className={estilos.acoes}>
              <div data-cena="botao-1" className={`${estilos.botaoCena} ${estilos.cena}`}>
                <Botao href="/perguntar" tamanho="g" variante="coral" icone="balao" larguraTotal transitionTypes={["nav-frente"]}>
                  Perguntar à Lina
                </Botao>
              </div>
              <div data-cena="botao-2" className={`${estilos.botaoCena} ${estilos.cena}`}>
                <Botao href="/avaliacao" tamanho="g" variante="petroleo" icone="aneis" larguraTotal transitionTypes={["nav-frente"]}>
                  Ver a avaliação
                </Botao>
              </div>
              <div data-cena="botao-3" className={`${estilos.botaoCena} ${estilos.cena}`}>
                <Botao href={ROTA_ENTRAR_ASSESSOR} tamanho="g" variante="creme" icone="prancheta" larguraTotal transitionTypes={["nav-frente"]}>
                  Entrar como assessor (demo)
                </Botao>
              </div>
            </div>

            {prova && prova.total > 0 ? (
              <p data-cena="prova" className={`${estilos.prova} ${estilos.cena}`}>
                <Pontos acertos={prova.acertos} total={prova.total} />
                <span>
                  <b>
                    {prova.acertos} de {prova.total}
                  </b>{" "}
                  respostas com a fonte certa
                </span>
              </p>
            ) : null}
          </div>

          <div className={estilos.colunaPalco}>
            <motion.div className={`${estilos.palco} ${estilos.paralaxe}`} style={{ y: yPalco }}>
              <p className="visualmente-oculto">
                Exemplo: a pessoa pergunta se pode pedir resgate com 20 dias. A Lina responde que ainda não, porque o
                prazo é de 30 dias corridos (Regulamento, versão 2.0, item 7.2).
              </p>

              <div data-cena="bolha" className={`${estilos.bolha} peca cor-coral ${estilos.cena}`} aria-hidden="true">
                <small className={estilos.rotuloFilme}>VOCÊ</small>
                <span className={estilos.digitacao}>
                  <span className={estilos.espaco}>{TEXTO_PERGUNTA}</span>
                  <span className={estilos.digitado}>{texto}</span>
                </span>
              </div>

              <div data-cena="resposta" className={`${estilos.resposta} peca cor-menta ${estilos.cena}`} aria-hidden="true">
                <Carimbo tipo="ok" className={estilos.carimboResposta}>
                  Fonte conferida
                </Carimbo>
                <p>Ainda não. O prazo é de 30 dias corridos: faltam 10.</p>
              </div>

              <div className={estilos.linaBox}>
                <div className={estilos.linaEscala}>
                  <div data-cena="lina" className={`${estilos.linaMov} ${estilos.cena}`}>
                    <Lina pose={pose} altura={400} animacao={ociosa} prioridade decorativa={false} />
                  </div>
                </div>
              </div>
            </motion.div>

            <button type="button" className={estilos.rever} onClick={reverCena}>
              <Icone nome="play" tamanho={14} />
              <span>ver a cena de novo</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
