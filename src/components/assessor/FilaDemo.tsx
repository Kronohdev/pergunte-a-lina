"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Lina } from "@/components/lina/Lina";
import { Botao } from "@/components/ui/Botao";
import { Carimbo } from "@/components/ui/Carimbo";
import { Icone } from "@/components/ui/Icone";
import {
  MOLAS,
  REGEX_DATA_ISO,
  TEXTOS_ENCAMINHAMENTO,
  formatarDataBR,
  hojeEmFusoPadrao,
  protocoloDaFila,
  type StatusFila,
} from "@/lib/contratos";
import { FILA_DEMO, type EntradaFilaDemo } from "./dadosDemo";
import { ROTA_FILA_DEMO } from "./rotas";
import estilos from "./FilaDemo.module.css";

type IdAba = "esperando" | "respondidas" | "faq" | "descartadas";

const ABAS: { id: IdAba; rotulo: string; status: StatusFila }[] = [
  { id: "esperando", rotulo: "Esperando", status: "pendente" },
  { id: "respondidas", rotulo: "Respondidas", status: "respondida" },
  { id: "faq", rotulo: "Viraram FAQ", status: "promovida" },
  { id: "descartadas", rotulo: "Descartadas", status: "descartada" },
];

const TEXTO_VAZIO: Record<Exclude<IdAba, "esperando">, string> = {
  respondidas: "Nada respondido ainda.",
  faq: "Nada virou FAQ ainda.",
  descartadas: "Nada descartado.",
};

const NOTA_ACOES = "Demonstração: os botões ainda não enviam.";

function abaDoStatus(status: StatusFila): IdAba {
  return ABAS.find((a) => a.status === status)?.id ?? "esperando";
}

function ConteudoFicha({ e }: { e: EntradaFilaDemo }) {
  return (
    <>
      <span className={estilos.fichaTopo}>
        <Carimbo tipo="pessoa">{TEXTOS_ENCAMINHAMENTO[e.motivo].rotulo}</Carimbo>
        <span className={`mono ${estilos.ha}`}>há {e.ha}</span>
      </span>
      <span className={estilos.fichaPergunta}>{e.pergunta}</span>
      <span className={estilos.fichaRodape}>
        <span>regras de {formatarDataBR(e.data_referencia)}</span>
        <span className="mono">{protocoloDaFila(e.id)}</span>
      </span>
    </>
  );
}

function Detalhe({ e, comVoltar }: { e: EntradaFilaDemo; comVoltar: boolean }) {
  const idNota = useId();
  const idTextarea = useId();
  const idTitulo = useId();
  const idData = useId();
  const [resposta, setResposta] = useState(e.resposta_assessor ?? "");
  const [virarFaq, setVirarFaq] = useState(e.status === "promovida");
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState(() => hojeEmFusoPadrao());
  const dataValida = REGEX_DATA_ISO.test(data);

  return (
    <article className={`papel ${estilos.detalhe}`} aria-label={`Pergunta ${protocoloDaFila(e.id)}`}>
      {comVoltar ? (
        <Link href={ROTA_FILA_DEMO} className={estilos.voltar} transitionTypes={["nav-volta"]}>
          <Icone nome="seta-esquerda" tamanho={20} /> Voltar
        </Link>
      ) : null}
      <p className={`mono ${estilos.detalheMeta}`}>
        {protocoloDaFila(e.id)} · {TEXTOS_ENCAMINHAMENTO[e.motivo].rotulo}
      </p>
      <blockquote className={estilos.pergunta}>{e.pergunta}</blockquote>

      <details className={estilos.lina}>
        <summary>O que a Lina respondeu</summary>
        <p>{e.resposta_lina}</p>
      </details>

      <div className={estilos.campo}>
        <label htmlFor={idTextarea} className={estilos.rotuloCampo}>
          Sua resposta
        </label>
        <textarea
          id={idTextarea}
          rows={6}
          className={estilos.textarea}
          value={resposta}
          onChange={(ev) => setResposta(ev.target.value)}
        />
      </div>

      <label className={estilos.interruptor}>
        <input
          type="checkbox"
          role="switch"
          checked={virarFaq}
          onChange={(ev) => setVirarFaq(ev.target.checked)}
        />
        <span className={estilos.trilho} aria-hidden="true" />
        <span>Virar item da FAQ</span>
      </label>

      <AnimatePresence initial={false}>
        {virarFaq ? (
          <motion.div
            key="faq"
            className={estilos.faqCampos}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={MOLAS.suave}
          >
            <div className={estilos.faqLinha}>
              <div className={estilos.campo}>
                <label htmlFor={idTitulo} className={estilos.rotuloCampo}>
                  Título do item
                </label>
                <input
                  id={idTitulo}
                  type="text"
                  className={estilos.input}
                  value={titulo}
                  onChange={(ev) => setTitulo(ev.target.value)}
                />
              </div>
              <div className={estilos.campo}>
                <label htmlFor={idData} className={estilos.rotuloCampo}>
                  Vale a partir de
                </label>
                <input
                  id={idData}
                  type="date"
                  className={estilos.input}
                  value={data}
                  onChange={(ev) => setData(ev.target.value)}
                />
              </div>
            </div>
            <div className={`peca cor-manteiga ${estilos.placa}`}>
              <p className={`mono ${estilos.placaSelo}`}>
                FAQ · criada pela equipe · item novo · vigente desde {dataValida ? formatarDataBR(data) : "—"}
              </p>
              {titulo ? <p className={estilos.placaTitulo}>{titulo}</p> : null}
              <p className={estilos.placaTexto}>{resposta || "O texto da sua resposta aparece aqui."}</p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className={estilos.acoes}>
        {virarFaq ? (
          <Botao variante="coral" disabled aria-describedby={idNota}>
            Enviar e criar FAQ
          </Botao>
        ) : (
          <Botao variante="petroleo" disabled aria-describedby={idNota}>
            Enviar resposta
          </Botao>
        )}
        <span className={estilos.descartar}>
          <Botao variante="fantasma" disabled aria-describedby={idNota}>
            Descartar
          </Botao>
        </span>
      </div>
      <p id={idNota} className={estilos.nota}>
        {NOTA_ACOES}
      </p>
    </article>
  );
}

export function FilaDemo({ itemInicial }: { itemInicial: string | null }) {
  const entradaInicial = itemInicial ? FILA_DEMO.find((e) => e.id === itemInicial) : undefined;
  const idBase = useId();
  const refsAbas = useRef<Record<IdAba, HTMLButtonElement | null>>({
    esperando: null,
    respondidas: null,
    faq: null,
    descartadas: null,
  });
  const [aba, setAba] = useState<IdAba>(entradaInicial ? abaDoStatus(entradaInicial.status) : "esperando");
  const [selecionado, setSelecionado] = useState<string | null>(
    entradaInicial?.id ?? FILA_DEMO.find((e) => e.status === "pendente")?.id ?? null,
  );

  const idPainel = `${idBase}-painel`;
  const idAba = (a: IdAba) => `${idBase}-aba-${a}`;
  const statusAba = ABAS.find((a) => a.id === aba)!.status;
  const entradas = FILA_DEMO.filter((e) => e.status === statusAba);
  const esperandoTotal = FILA_DEMO.filter((e) => e.status === "pendente").length;
  const detalhe = FILA_DEMO.find((e) => e.id === selecionado && e.status === statusAba) ?? null;

  function trocarAba(nova: IdAba) {
    setAba(nova);
    const st = ABAS.find((a) => a.id === nova)!.status;
    setSelecionado(FILA_DEMO.find((e) => e.status === st)?.id ?? null);
  }

  function aoTeclar(ev: KeyboardEvent<HTMLButtonElement>, indice: number) {
    let alvo = -1;
    if (ev.key === "ArrowRight") alvo = (indice + 1) % ABAS.length;
    else if (ev.key === "ArrowLeft") alvo = (indice - 1 + ABAS.length) % ABAS.length;
    else if (ev.key === "Home") alvo = 0;
    else if (ev.key === "End") alvo = ABAS.length - 1;
    if (alvo < 0) return;
    ev.preventDefault();
    trocarAba(ABAS[alvo].id);
    refsAbas.current[ABAS[alvo].id]?.focus();
  }

  return (
    <div className={estilos.fila} data-detalhe={entradaInicial ? "1" : "0"}>
      <div className={estilos.colLista}>
        <div role="tablist" aria-label="Perguntas da fila" className={estilos.abas}>
          {ABAS.map((a, i) => {
            const ativa = a.id === aba;
            return (
              <button
                key={a.id}
                ref={(el) => {
                  refsAbas.current[a.id] = el;
                }}
                id={idAba(a.id)}
                type="button"
                role="tab"
                aria-selected={ativa}
                aria-controls={idPainel}
                tabIndex={ativa ? 0 : -1}
                className={estilos.aba}
                onClick={() => trocarAba(a.id)}
                onKeyDown={(ev) => aoTeclar(ev, i)}
              >
                {a.id === "esperando" ? `${a.rotulo} (${esperandoTotal})` : a.rotulo}
              </button>
            );
          })}
        </div>

        <div id={idPainel} role="tabpanel" aria-labelledby={idAba(aba)} className={estilos.painel}>
          {entradas.length === 0 ? (
            aba === "esperando" ? (
              <div className={estilos.vazio}>
                <Lina pose="comemorando" altura={170} animacao="respirar" />
                <p>Fila vazia.</p>
              </div>
            ) : (
              <p className={estilos.vazioTexto}>{TEXTO_VAZIO[aba]}</p>
            )
          ) : (
            <motion.ul
              key={aba}
              className={estilos.lista}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={MOLAS.entrada}
            >
              {entradas.map((e) => {
                const marcada = e.id === detalhe?.id;
                return (
                  <li key={e.id} className={`papel ${estilos.ficha}`} data-selecionada={marcada}>
                    <button
                      type="button"
                      className={`${estilos.fichaLink} ${estilos.soLg}`}
                      aria-pressed={marcada}
                      onClick={() => setSelecionado(e.id)}
                    >
                      <ConteudoFicha e={e} />
                    </button>
                    <Link
                      className={`${estilos.fichaLink} ${estilos.soBase}`}
                      href={`${ROTA_FILA_DEMO}&item=${e.id}`}
                      transitionTypes={["nav-frente"]}
                    >
                      <ConteudoFicha e={e} />
                    </Link>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </div>
      </div>

      <div className={estilos.colDetalhe}>
        {detalhe ? (
          <Detalhe key={detalhe.id} e={detalhe} comVoltar={!!entradaInicial} />
        ) : (
          <div className={`papel ${estilos.detalheVazio}`}>
            <p>Escolha uma pergunta.</p>
          </div>
        )}
      </div>
    </div>
  );
}
