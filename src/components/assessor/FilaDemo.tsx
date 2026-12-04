"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Lina } from "@/components/lina/Lina";
import { Bloco } from "@/components/ui/Bloco";
import { Botao } from "@/components/ui/Botao";
import { Carimbo } from "@/components/ui/Carimbo";
import { Icone } from "@/components/ui/Icone";
import { NumeroAnimado } from "@/components/ui/NumeroAnimado";
import {
  LIMITES_ASSESSOR,
  MOLAS,
  REGEX_DATA_ISO,
  TEXTOS_ENCAMINHAMENTO,
  formatarDataBR,
  hojeEmFusoPadrao,
  protocoloDaFila,
  type AcaoAssessor,
  type EntradaFilaPainel,
  type ErroApi,
  type RespostaAcaoAssessor,
  type RespostaFilaAssessor,
  type ResumoFeedback,
  type StatusFila,
} from "@/lib/contratos";
import { ROTA_FILA_DEMO } from "./rotas";
import estilosPagina from "./Assessor.module.css";
import estilos from "./FilaDemo.module.css";

const API_FILA = "/api/assessor/fila";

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

function abaDoStatus(status: StatusFila): IdAba {
  return ABAS.find((a) => a.status === status)?.id ?? "esperando";
}

export function haQuanto(iso: string, agora = Date.now()): string {
  const min = Math.max(0, Math.round((agora - Date.parse(iso)) / 60_000));
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 dia" : `${d} dias`;
}

export function tempoMedio(entradas: EntradaFilaPainel[]): string {
  const tempos = entradas
    .filter((e) => e.respondido_em && (e.status === "respondida" || e.status === "promovida"))
    .map((e) => Date.parse(e.respondido_em as string) - Date.parse(e.criado_em))
    .filter((t) => Number.isFinite(t) && t >= 0);
  if (tempos.length === 0) return "—";
  const min = Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length / 60_000);
  return min < 60 ? `${Math.max(1, min)} min` : `${Math.round(min / 60)} h`;
}

function tituloPadrao(pergunta: string): string {
  const t = pergunta.replace(/\s+/g, " ").trim();
  const max = LIMITES_ASSESSOR.TITULO_MAX_CARACTERES;
  return [...t].length <= max ? t : [...t].slice(0, max - 1).join("") + "…";
}

async function lerErro(r: Response): Promise<string> {
  try {
    const corpo = (await r.json()) as Partial<ErroApi>;
    if (typeof corpo.erro === "string") return corpo.erro;
  } catch {
    // sem corpo JSON
  }
  return "Não deu certo. Tente de novo.";
}

function ConteudoFicha({ e }: { e: EntradaFilaPainel }) {
  return (
    <>
      <span className={estilos.fichaTopo}>
        <Carimbo tipo="pessoa">{TEXTOS_ENCAMINHAMENTO[e.motivo]?.rotulo ?? "Encaminhada"}</Carimbo>
        <span className={`mono ${estilos.ha}`}>{e.demo ? "exemplo · " : "sua · "}há {haQuanto(e.criado_em)}</span>
      </span>
      <span className={estilos.fichaPergunta}>{e.pergunta}</span>
      <span className={estilos.fichaRodape}>
        <span>regras de {formatarDataBR(e.data_referencia)}</span>
        <span className="mono">{protocoloDaFila(e.id)}</span>
      </span>
    </>
  );
}

function PlacaFaq({ titulo, texto, data }: { titulo: string; texto: string; data: string | null }) {
  return (
    <div className={`peca cor-manteiga ${estilos.placa}`}>
      <p className={`mono ${estilos.placaSelo}`}>
        FAQ · criada pela equipe · item novo · vigente desde {data ? formatarDataBR(data) : "—"}
      </p>
      {titulo ? <p className={estilos.placaTitulo}>{titulo}</p> : null}
      <p className={estilos.placaTexto}>{texto || "O texto da sua resposta aparece aqui."}</p>
    </div>
  );
}

function Detalhe({
  e,
  comVoltar,
  ocupado,
  agir,
}: {
  e: EntradaFilaPainel;
  comVoltar: boolean;
  ocupado: boolean;
  agir: (a: AcaoAssessor) => Promise<string | null>;
}) {
  const idNota = useId();
  const idTextarea = useId();
  const idTitulo = useId();
  const idData = useId();
  const [resposta, setResposta] = useState(e.resposta_assessor ?? "");
  const [virarFaq, setVirarFaq] = useState(false);
  const [titulo, setTitulo] = useState(() => tituloPadrao(e.pergunta));
  const [data, setData] = useState(() => hojeEmFusoPadrao());
  const [erro, setErro] = useState<string | null>(null);
  const dataValida = REGEX_DATA_ISO.test(data);
  const aberta = e.status === "pendente" || e.status === "respondida";
  const tamanho = [...resposta.trim()].length;
  const podeEnviar =
    !ocupado &&
    tamanho >= LIMITES_ASSESSOR.RESPOSTA_MIN_CARACTERES &&
    tamanho <= LIMITES_ASSESSOR.RESPOSTA_MAX_CARACTERES &&
    (!virarFaq || (dataValida && titulo.trim().length >= LIMITES_ASSESSOR.TITULO_MIN_CARACTERES));

  async function enviar() {
    setErro(null);
    const falha = await agir({
      acao: "responder",
      id: e.id,
      resposta,
      promover: virarFaq ? { titulo, vigencia_inicio: data } : null,
    });
    if (falha) setErro(falha);
  }

  async function descartar() {
    setErro(null);
    const falha = await agir({ acao: "descartar", id: e.id });
    if (falha) setErro(falha);
  }

  return (
    <article className={`papel ${estilos.detalhe}`} aria-label={`Pergunta ${protocoloDaFila(e.id)}`}>
      {comVoltar ? (
        <Link href={ROTA_FILA_DEMO} className={estilos.voltar} transitionTypes={["nav-volta"]}>
          <Icone nome="seta-esquerda" tamanho={20} /> Voltar
        </Link>
      ) : null}
      <p className={`mono ${estilos.detalheMeta}`}>
        {protocoloDaFila(e.id)} · {TEXTOS_ENCAMINHAMENTO[e.motivo]?.rotulo ?? "Encaminhada"} ·{" "}
        {e.demo ? "exemplo fictício" : "enviada deste navegador"}
      </p>
      <blockquote className={estilos.pergunta}>{e.pergunta}</blockquote>

      <details className={estilos.lina}>
        <summary>O que a Lina respondeu</summary>
        <p>{e.resposta_lina}</p>
      </details>

      {e.status === "promovida" && e.faq ? (
        <>
          <PlacaFaq titulo={e.faq.titulo} texto={e.faq.texto} data={e.faq.vigencia_inicio} />
          <div className={estilos.sucesso} role="status">
            <p>
              <b>Virou FAQ.</b> Agora a Lina cita este item quando alguém perguntar isso neste navegador.
            </p>
            <div className={estilos.acoes}>
              <Botao href="/perguntar" variante="coral" icone="seta" iconeDepois transitionTypes={["nav-frente"]}>
                Perguntar de novo à Lina
              </Botao>
              <Link
                className={estilos.linkFonte}
                href={`/fonte/${encodeURIComponent(e.faq.documento_id)}?item=${encodeURIComponent(e.faq.numero)}`}
              >
                Ver o item da FAQ
              </Link>
            </div>
          </div>
        </>
      ) : null}

      {e.status === "promovida" && !e.faq && e.resposta_assessor ? (
        <PlacaFaq titulo="" texto={e.resposta_assessor} data={null} />
      ) : null}

      {e.status === "descartada" ? <p className={estilos.nota}>Pergunta descartada.</p> : null}

      {aberta ? (
        <>
          <div className={estilos.campo}>
            <label htmlFor={idTextarea} className={estilos.rotuloCampo}>
              Sua resposta {e.status === "respondida" ? "(já enviada)" : ""}
            </label>
            <textarea
              id={idTextarea}
              rows={6}
              maxLength={LIMITES_ASSESSOR.RESPOSTA_MAX_CARACTERES}
              className={estilos.textarea}
              value={resposta}
              onChange={(ev) => setResposta(ev.target.value)}
              placeholder="Escreva em português simples, como falaria com o investidor."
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
                      maxLength={LIMITES_ASSESSOR.TITULO_MAX_CARACTERES}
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
                      min="2026-01-01"
                      max="2027-12-31"
                      onChange={(ev) => setData(ev.target.value)}
                    />
                  </div>
                </div>
                <PlacaFaq titulo={titulo} texto={resposta} data={dataValida ? data : null} />
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className={estilos.acoes}>
            {virarFaq ? (
              <Botao variante="coral" disabled={!podeEnviar} aria-describedby={idNota} onClick={enviar}>
                {ocupado ? "Enviando…" : "Enviar e criar FAQ"}
              </Botao>
            ) : (
              <Botao variante="petroleo" disabled={!podeEnviar} aria-describedby={idNota} onClick={enviar}>
                {ocupado ? "Enviando…" : e.status === "respondida" ? "Atualizar resposta" : "Enviar resposta"}
              </Botao>
            )}
            {e.status === "pendente" ? (
              <span className={estilos.descartar}>
                <Botao variante="fantasma" disabled={ocupado} onClick={descartar}>
                  Descartar
                </Botao>
              </span>
            ) : null}
          </div>
          {erro ? (
            <p className={estilos.erro} role="alert">
              {erro}
            </p>
          ) : null}
          <p id={idNota} className={estilos.nota}>
            {virarFaq
              ? "Demonstração: a FAQ nova vale só neste navegador, por 24 h. A base oficial não muda."
              : "A resposta aparece para o investidor no bilhete do chat."}
          </p>
        </>
      ) : null}
    </article>
  );
}

function Kpis({ entradas }: { entradas: EntradaFilaPainel[] }) {
  const esperando = entradas.filter((e) => e.status === "pendente").length;
  const respondidas = entradas.filter((e) => e.status === "respondida" || e.status === "promovida").length;
  const faq = entradas.filter((e) => e.status === "promovida").length;
  return (
    <>
      <Bloco cor="lilas" tamanho="kpi" entrar indice={0}>
        <div className={estilosPagina.kpi}>
          <p className={estilosPagina.kpiRotulo}>Esperando</p>
          <NumeroAnimado valor={esperando} rotuloLeitor={`${esperando} perguntas esperando`} className={estilosPagina.kpiNumero} />
        </div>
      </Bloco>
      <Bloco cor="papel" tamanho="kpi" entrar indice={1}>
        <div className={estilosPagina.kpi}>
          <p className={estilosPagina.kpiRotulo}>Respondidas</p>
          <NumeroAnimado valor={respondidas} rotuloLeitor={`${respondidas} respondidas`} className={estilosPagina.kpiNumero} />
        </div>
      </Bloco>
      <Bloco cor="manteiga" tamanho="kpi" entrar indice={2}>
        <div className={estilosPagina.kpi}>
          <p className={estilosPagina.kpiRotulo}>Viraram FAQ</p>
          <NumeroAnimado valor={faq} rotuloLeitor={`${faq} viraram FAQ`} className={estilosPagina.kpiNumero} />
        </div>
      </Bloco>
      <Bloco cor="papel" tamanho="kpi" entrar indice={3}>
        <div className={estilosPagina.kpi}>
          <p className={estilosPagina.kpiRotulo}>Tempo médio</p>
          <p className={estilosPagina.kpiMono}>{tempoMedio(entradas)}</p>
        </div>
      </Bloco>
    </>
  );
}

/** Painel do assessor ligado ao banco: fila da sessão de demonstração deste navegador. */
export function PainelFila({ itemInicial }: { itemInicial: string | null }) {
  const [entradas, setEntradas] = useState<EntradaFilaPainel[] | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aba, setAba] = useState<IdAba>("esperando");
  const [selecionado, setSelecionado] = useState<string | null>(itemInicial);
  const iniciou = useRef(false);
  const idBase = useId();
  const refsAbas = useRef<Record<IdAba, HTMLButtonElement | null>>({
    esperando: null,
    respondidas: null,
    faq: null,
    descartadas: null,
  });

  const [feedback, setFeedback] = useState<ResumoFeedback | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await fetch(API_FILA, { cache: "no-store", credentials: "same-origin" });
      if (!r.ok) {
        setErroCarga(await lerErro(r));
        return;
      }
      const corpo = (await r.json()) as RespostaFilaAssessor;
      setErroCarga(null);
      setEntradas(corpo.entradas);
      setFeedback(corpo.feedback ?? null);
    } catch {
      setErroCarga("Sem conexão. Tente de novo.");
    }
  }, []);

  // Primeira carga e recarga ao voltar para a aba (a pergunta nova do chat aparece sozinha).
  useEffect(() => {
    void carregar();
    const aoVoltar = () => {
      if (document.visibilityState === "visible") void carregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
    };
  }, [carregar]);

  // Na primeira carga: abre a aba do item pedido (ou a pergunta mais nova esperando).
  useEffect(() => {
    if (!entradas || iniciou.current) return;
    iniciou.current = true;
    const alvo = itemInicial ? entradas.find((e) => e.id === itemInicial) : undefined;
    if (alvo) {
      setAba(abaDoStatus(alvo.status));
      setSelecionado(alvo.id);
    } else {
      setSelecionado(entradas.find((e) => e.status === "pendente")?.id ?? null);
    }
  }, [entradas, itemInicial]);

  async function agir(acao: AcaoAssessor): Promise<string | null> {
    setOcupado(true);
    try {
      const r = await fetch(API_FILA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(acao),
      });
      if (!r.ok) return await lerErro(r);
      const corpo = (await r.json()) as RespostaAcaoAssessor;
      setEntradas(corpo.entradas);
      if (acao.acao === "restaurar") {
        setAba("esperando");
        setSelecionado(corpo.entradas.find((e) => e.status === "pendente")?.id ?? null);
      } else {
        // Segue a entrada para a aba nova (ex.: "Viraram FAQ"), mostrando o resultado.
        const nova = corpo.entradas.find((e) => e.id === acao.id);
        if (nova) setAba(abaDoStatus(nova.status));
      }
      return null;
    } catch {
      return "Sem conexão. Tente de novo.";
    } finally {
      setOcupado(false);
    }
  }

  const lista = entradas ?? [];
  const idPainel = `${idBase}-painel`;
  const idAba = (a: IdAba) => `${idBase}-aba-${a}`;
  const statusAba = ABAS.find((a) => a.id === aba)!.status;
  const daAba = lista.filter((e) => e.status === statusAba);
  const esperandoTotal = lista.filter((e) => e.status === "pendente").length;
  const detalhe = lista.find((e) => e.id === selecionado && e.status === statusAba) ?? null;
  const comItem = !!itemInicial;
  const escondeNaBase = comItem ? estilosPagina.semBaseComItem : "";

  function trocarAba(nova: IdAba) {
    setAba(nova);
    const st = ABAS.find((a) => a.id === nova)!.status;
    setSelecionado(lista.find((e) => e.status === st)?.id ?? null);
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
    <>
      <div className={`bento ${escondeNaBase}`}>
        <Kpis entradas={lista} />
      </div>
      {feedback && feedback.ajudou + feedback.nao_ajudou > 0 ? (
        <p className={estilos.ajudou}>
          <b>Ajudou:</b> {feedback.ajudou} de {feedback.ajudou + feedback.nao_ajudou} respostas avaliadas
        </p>
      ) : null}

      {erroCarga ? (
        <div className={`papel ${estilos.detalheVazio}`} role="alert">
          <p>{erroCarga}</p>
          <Botao variante="petroleo" onClick={() => void carregar()}>
            Tentar de novo
          </Botao>
        </div>
      ) : null}

      <div className={estilos.fila} data-detalhe={comItem ? "1" : "0"} aria-busy={entradas === null}>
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
            {entradas === null ? (
              <p className={estilos.vazioTexto}>{erroCarga ? "" : "Carregando a fila…"}</p>
            ) : daAba.length === 0 ? (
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
                {daAba.map((e) => {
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
            <Detalhe key={`${detalhe.id}:${detalhe.status}`} e={detalhe} comVoltar={comItem} ocupado={ocupado} agir={agir} />
          ) : (
            <div className={`papel ${estilos.detalheVazio}`}>
              <p>{entradas === null ? "Carregando…" : "Escolha uma pergunta."}</p>
            </div>
          )}
        </div>
      </div>

      <footer className={`${estilosPagina.rodape} ${escondeNaBase}`}>
        <Botao variante="fantasma" disabled={ocupado || entradas === null} onClick={() => void agir({ acao: "restaurar" })}>
          Restaurar demo
        </Botao>
        <p className={estilosPagina.rodapeNota}>
          Exemplos fictícios. Você só vê os exemplos e as perguntas enviadas deste navegador.
        </p>
      </footer>
    </>
  );
}
