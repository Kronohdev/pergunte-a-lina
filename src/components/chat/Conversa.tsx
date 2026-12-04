"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CODIGOS_ERRO,
  ACOES,
  CHAVES_SESSAO,
  LIMITES,
  MENSAGENS_ERRO,
  POSES_LINA,
  TIPO_FLUXO_PERGUNTA,
  EQUIPE_LINA,
  TEXTOS_ERRO_UI,
  dataReferenciaValida,
  type CodigoErro,
  type DataISO,
  type EstadoLina,
  type ErroApi,
  type MapaVigencias,
  type PoseLina,
  type RespostaLina,
  type TrocaConversa,
} from "@/lib/contratos";
import { poseDoEstado } from "@/components/lina/estadosLina";
import { detectarTema, type TemaDetectado } from "@/components/lina/temaDigitacao";
import { CartaoErro } from "@/components/ui/CartaoErro";
import { BolhaPergunta } from "./BolhaPergunta";
import { ChipData } from "./ChipData";
import { Compositor } from "./Compositor";
import { EstadoVazio } from "./EstadoVazio";
import { CartaoResposta } from "./CartaoResposta";
import { IndicadorPensando, frasePasso, passosIniciais, type PassosVivos } from "./IndicadorPensando";
import { lerFluxo } from "./fluxoPergunta";
import { SeletorData } from "./SeletorData";
import {
  adicionarTroca,
  estadoDaResposta,
  lerConversa,
  nomesTransicaoUnicos,
  novoIdLocal,
  textoAnuncio,
} from "./sessaoConversa";
import { pararFala } from "./opcoes/voz";
import estilos from "./Conversa.module.css";

interface Pendente {
  id: string;
  pergunta: string;
  data: DataISO;
  passos: PassosVivos;
  demorando: boolean;
}

interface EstadoResposta {
  estado: EstadoLina;
  pose: PoseLina;
}

type CodigoFalha = CodigoErro | "offline";

const POSES_PRECARREGAR: PoseLina[] = ["pensando", "explicando", "alerta", "bracos-cruzados", "cofrinho", "comparando"];
const INICIO: EstadoResposta = { estado: "boas_vindas", pose: "ola" };

function guardar(chave: string, valor: string) {
  try {
    sessionStorage.setItem(chave, valor);
  } catch {
    /* modo privado: a conversa fica só em memória */
  }
}

function ler(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

function movimentoReduzido(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function respostaPlausivel(v: unknown): v is RespostaLina {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Partial<RespostaLina>;
  return (
    typeof r.texto === "string" &&
    (ACOES as readonly unknown[]).includes(r.acao) &&
    Array.isArray(r.citacoes) &&
    typeof r.data_referencia === "string"
  );
}

export function Conversa({ vigencias, dataUrl, hoje }: { vigencias: MapaVigencias; dataUrl: DataISO | null; hoje: DataISO }) {
  const reduzir = useReducedMotion();

  const [trocas, setTrocas] = useState<TrocaConversa[]>([]);
  const [restauradas, setRestauradas] = useState<Set<string>>(() => new Set());
  const [lido, setLido] = useState(false);
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const [data, setData] = useState<DataISO>(dataUrl ?? hoje);
  const [pose, setPose] = useState<PoseLina>("ola");
  const [ultimoEstadoResposta, setUltimoEstadoResposta] = useState<EstadoResposta>(INICIO);
  const [tema, setTema] = useState<TemaDetectado | null>(null);
  const [pulso, setPulso] = useState(0);
  const [focado, setFocado] = useState(false);
  const [valor, setValor] = useState("");
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [seletorAberto, setSeletorAberto] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const [destacar, setDestacar] = useState<string | null>(null);

  // Espelhos para uso dentro de timers e async (evitam valores velhos).
  const trocasRef = useRef<TrocaConversa[]>([]);
  const dataRef = useRef<DataISO>(dataUrl ?? hoje);
  const poseRef = useRef<PoseLina>("ola");
  const valorRef = useRef("");
  const pendenteRef = useRef(false);
  const ultimoRef = useRef<EstadoResposta>(INICIO);
  const sessaoRef = useRef<string | null>(null);
  const montadoRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const aliasRef = useRef<Map<string, string>>(new Map());
  const focoProgramaticoRef = useRef(false);
  const ultimoPulsoRef = useRef(0);
  const ultimaPoseRef = useRef(0);
  const poseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const digitacaoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const desfocoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const campoRef = useRef<HTMLTextAreaElement>(null);
  const chipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    trocasRef.current = trocas;
    dataRef.current = data;
    poseRef.current = pose;
    valorRef.current = valor;
    pendenteRef.current = pendente !== null;
    ultimoRef.current = ultimoEstadoResposta;
  });

  const agendar = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const esperar = useCallback(
    (ms: number) => new Promise<void>((resolve) => agendar(resolve, ms)),
    [agendar],
  );

  const limpar = useCallback((id: ReturnType<typeof setTimeout> | null) => {
    if (id !== null) {
      clearTimeout(id);
      timersRef.current.delete(id);
    }
  }, []);

  // Montagem: data, sessão, conversa restaurada, âncora e pré-carga das poses.
  useEffect(() => {
    montadoRef.current = true;
    const timers = timersRef.current;

    let d: DataISO | null = dataUrl;
    if (!d) {
      const salva = ler(CHAVES_SESSAO.data);
      if (dataReferenciaValida(salva)) {
        d = salva;
        if (salva !== hoje) {
          window.history.replaceState(null, "", "/perguntar?data=" + salva + window.location.hash);
        }
      }
    } else {
      guardar(CHAVES_SESSAO.data, d);
    }
    setData(d ?? hoje);

    let sessao = ler(CHAVES_SESSAO.sessao);
    if (!sessao || !/^[A-Za-z0-9_-]{8,64}$/.test(sessao)) {
      sessao = crypto.randomUUID().replace(/-/g, "");
      guardar(CHAVES_SESSAO.sessao, sessao);
    }
    sessaoRef.current = sessao;

    const lidas = lerConversa(ler(CHAVES_SESSAO.conversa));
    setTrocas(lidas);
    setRestauradas(new Set(lidas.map((t) => t.id)));
    for (let i = lidas.length - 1; i >= 0; i--) {
      const r = lidas[i].resposta;
      if (r) {
        const estado = estadoDaResposta(r);
        const ultimo: EstadoResposta = {
          estado,
          pose: poseDoEstado(estado, "ola", r.pose),
        };
        setPose(ultimo.pose);
        setUltimoEstadoResposta(ultimo);
        break;
      }
    }
    setLido(true);

    const hash = window.location.hash;
    if (hash.startsWith("#resposta-")) {
      const id = hash.slice("#resposta-".length);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          document.getElementById(hash.slice(1))?.scrollIntoView({
            block: "center",
            behavior: movimentoReduzido() ? "auto" : "smooth",
          });
        }),
      );
      setDestacar(id);
      const t = setTimeout(() => setDestacar(null), 2000);
      timers.add(t);
    }

    const precarregar = () => {
      for (const p of POSES_PRECARREGAR) {
        const img = new Image();
        img.src = POSES_LINA[p].src;
      }
    };
    let ocioso: number | null = null;
    let reserva: ReturnType<typeof setTimeout> | null = null;
    if (typeof window.requestIdleCallback === "function") ocioso = window.requestIdleCallback(precarregar);
    else reserva = setTimeout(precarregar, 1500);

    return () => {
      montadoRef.current = false;
      abortRef.current?.abort();
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      if (poseTimerRef.current) clearTimeout(poseTimerRef.current);
      if (digitacaoTimerRef.current) clearTimeout(digitacaoTimerRef.current);
      if (desfocoTimerRef.current) clearTimeout(desfocoTimerRef.current);
      if (ocioso !== null && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(ocioso);
      if (reserva) clearTimeout(reserva);
    };
    // Roda uma vez: dataUrl e hoje vêm do servidor e não mudam durante a vida do componente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const salvarConversa = useCallback((lista: TrocaConversa[]) => {
    guardar(CHAVES_SESSAO.conversa, JSON.stringify(lista));
  }, []);

  const pedirPose = useCallback(
    (nova: PoseLina) => {
      limpar(poseTimerRef.current);
      poseTimerRef.current = null;
      const espera = Math.max(0, 600 - (Date.now() - ultimaPoseRef.current));
      const aplicar = () => {
        ultimaPoseRef.current = Date.now();
        setPose(nova);
      };
      if (espera === 0) aplicar();
      else poseTimerRef.current = agendar(aplicar, espera);
    },
    [agendar, limpar],
  );

  // O compositor fica no fim do documento: rolar até o fundo mostra o fim da conversa logo acima dele.
  const rolarAoFim = useCallback(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: movimentoReduzido() ? "auto" : "smooth" });
  }, []);

  const enviar = useCallback(
    async (texto: string, dataEnvio?: DataISO) => {
      const t = texto.trim();
      if (pendenteRef.current) return;
      if (t.length < LIMITES.PERGUNTA_MIN_CARACTERES) {
        setErroLocal(MENSAGENS_ERRO.PERGUNTA_CURTA);
        return;
      }
      const dataDaPergunta = dataEnvio ?? dataRef.current;
      const id = novoIdLocal();

      pararFala();
      pendenteRef.current = true;
      setErroLocal(null);
      setPendente({ id, pergunta: t, data: dataDaPergunta, passos: passosIniciais(), demorando: false });
      setValor("");
      valorRef.current = "";
      setTema(null);
      limpar(digitacaoTimerRef.current);
      limpar(desfocoTimerRef.current);
      limpar(poseTimerRef.current);
      setPose("pensando");
      ultimaPoseRef.current = Date.now();
      setAnuncio("A Lina passou sua pergunta para a equipe.");
      requestAnimationFrame(rolarAoFim);

      const controller = new AbortController();
      abortRef.current = controller;
      const tDemora = agendar(() => setPendente((p) => (p ? { ...p, demorando: true } : p)), 8000);
      const tAborta = agendar(() => controller.abort(), 30000);

      let resposta: RespostaLina | null = null;
      let falha: CodigoFalha | null = null;
      try {
        const res = await fetch("/api/perguntar", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: TIPO_FLUXO_PERGUNTA },
          body: JSON.stringify({ pergunta: t, data_referencia: dataDaPergunta, sessao: sessaoRef.current ?? undefined }),
          signal: controller.signal,
        });
        const tipo = res.headers.get("content-type") ?? "";
        if (res.ok && tipo.includes(TIPO_FLUXO_PERGUNTA) && res.body) {
          // Fluxo em tempo real: cada passo da equipe muda de estado quando o servidor avisa.
          await lerFluxo(res.body, (ev) => {
            if (!montadoRef.current) return;
            if (ev.tipo === "passo" && ev.estado === "comecou") {
              setPendente((p) => (p ? { ...p, passos: { ...p.passos, [ev.passo]: { estado: "trabalhando" } } } : p));
              setAnuncio(frasePasso(ev.passo));
            } else if (ev.tipo === "passo") {
              const r = ev.resultado;
              setPendente((p) =>
                p
                  ? { ...p, passos: { ...p.passos, [ev.passo]: { estado: r.ok ? "feito" : "falhou", duracao_ms: r.duracao_ms, detalhe: r.detalhe } } }
                  : p,
              );
            } else if (ev.tipo === "resposta") {
              if (respostaPlausivel(ev.resposta)) resposta = ev.resposta;
              else falha = "erro_interno";
            } else {
              falha = (CODIGOS_ERRO as readonly unknown[]).includes(ev.codigo) ? (ev.codigo as CodigoErro) : "erro_interno";
            }
          });
          if (!resposta && !falha) falha = "servico_indisponivel";
        } else if (res.ok) {
          // Servidor sem fluxo: resposta única; os passos vêm prontos em resposta.equipe.
          const json: unknown = await res.json();
          if (respostaPlausivel(json)) resposta = json;
          else falha = "erro_interno";
        } else {
          try {
            const e = (await res.json()) as Partial<ErroApi>;
            falha = (CODIGOS_ERRO as readonly unknown[]).includes(e.codigo) ? (e.codigo as CodigoErro) : "erro_interno";
          } catch {
            falha = "erro_interno";
          }
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") falha = "servico_indisponivel";
        else if (e instanceof TypeError) falha = navigator.onLine === false ? "offline" : "servico_indisponivel";
        else falha = "erro_interno";
      } finally {
        limpar(tDemora);
        limpar(tAborta);
      }
      if (!montadoRef.current) return;

      // Fecha o que ficou aberto: com resposta, os passos vêm de resposta.equipe (vale também sem fluxo).
      setPendente((p) => {
        if (!p) return p;
        const passos = { ...p.passos };
        for (const m of EQUIPE_LINA) {
          const real = resposta?.equipe?.find((x) => x.id === m.id);
          if (real) passos[m.id] = { estado: real.ok ? "feito" : "falhou", duracao_ms: real.duracao_ms, detalhe: real.detalhe };
          else if (passos[m.id].estado === "trabalhando") passos[m.id] = { estado: "falhou" };
        }
        return { ...p, passos, demorando: false };
      });
      await esperar(resposta ? 450 : 0);
      if (!montadoRef.current) return;

      const idResposta = resposta?.pergunta_id;
      const idTroca = idResposta && !trocasRef.current.some((x) => x.id === idResposta) ? idResposta : id;
      const codigoFinal: CodigoFalha = falha ?? "erro_interno";
      const troca: TrocaConversa = {
        id: idTroca,
        pergunta: t,
        data_referencia: dataDaPergunta,
        resposta,
        erro: resposta ? null : { codigo: codigoFinal, mensagem: TEXTOS_ERRO_UI[codigoFinal].texto },
        criado_em: new Date().toISOString(),
      };
      aliasRef.current.set(idTroca, id);
      const nova = adicionarTroca(trocasRef.current, troca);
      trocasRef.current = nova;
      setTrocas(nova);
      salvarConversa(nova);

      if (resposta) {
        const estado = estadoDaResposta(resposta);
        const novaPose = poseDoEstado(estado, poseRef.current, resposta.pose);
        setPose(novaPose);
        ultimaPoseRef.current = Date.now();
        const ultimo: EstadoResposta = { estado, pose: novaPose };
        ultimoRef.current = ultimo;
        setUltimoEstadoResposta(ultimo);
        setAnuncio(textoAnuncio(resposta));
      } else {
        const estado: EstadoLina = codigoFinal === "limite_excedido" ? "limite" : "erro";
        setPose(poseDoEstado(estado, poseRef.current));
        setAnuncio(TEXTOS_ERRO_UI[codigoFinal].titulo);
      }

      pendenteRef.current = false;
      setPendente(null);
      requestAnimationFrame(() => requestAnimationFrame(rolarAoFim));
      focoProgramaticoRef.current = true;
      campoRef.current?.focus({ preventScroll: true });
      setFocado(true);
      requestAnimationFrame(() => {
        focoProgramaticoRef.current = false;
      });
    },
    [agendar, esperar, limpar, rolarAoFim, salvarConversa],
  );

  const refazer = useCallback(
    (troca: TrocaConversa) => {
      if (pendenteRef.current) return;
      const nova = trocasRef.current.filter((x) => x.id !== troca.id);
      trocasRef.current = nova;
      setTrocas(nova);
      salvarConversa(nova);
      void enviar(troca.pergunta, troca.data_referencia);
    },
    [enviar, salvarConversa],
  );

  const aplicarVolta = useCallback(() => {
    const u = ultimoRef.current;
    setPose(u.pose);
    poseRef.current = u.pose;
    setTema(null);
  }, []);

  const aoFocar = useCallback(() => {
    limpar(desfocoTimerRef.current);
    desfocoTimerRef.current = null;
    if (focoProgramaticoRef.current || pendenteRef.current) return;
    setFocado(true);
  }, [limpar]);

  const aoDesfocar = useCallback(() => {
    setFocado(false);
    if (pendenteRef.current) return;
    limpar(desfocoTimerRef.current);
    desfocoTimerRef.current = agendar(() => {
      if (valorRef.current.trim() === "" && !pendenteRef.current) aplicarVolta();
    }, 4000);
  }, [agendar, aplicarVolta, limpar]);

  const aoMudarValor = useCallback(
    (v: string) => {
      setValor(v);
      valorRef.current = v;
      setErroLocal(null);
      if (pendenteRef.current) return;

      const agora = Date.now();
      if (agora - ultimoPulsoRef.current >= 180) {
        ultimoPulsoRef.current = agora;
        setPulso((p) => p + 1);
      }

      limpar(digitacaoTimerRef.current);
      digitacaoTimerRef.current = agendar(() => {
        if (pendenteRef.current) return;
        const texto = valorRef.current;
        if (texto.trim() === "") {
          setTema(null);
          return;
        }
        const detectado = detectarTema(texto);
        setTema(detectado);
        pedirPose(poseDoEstado(detectado.estado, poseRef.current));
      }, 250);
    },
    [agendar, limpar, pedirPose],
  );

  const mudarData = useCallback(
    (d: DataISO | null) => {
      const nova = d ?? hoje;
      setData(nova);
      dataRef.current = nova;
      guardar(CHAVES_SESSAO.data, nova);
      window.history.replaceState(null, "", nova === hoje ? "/perguntar" : "/perguntar?data=" + nova);
    },
    [hoje],
  );

  const nomes = useMemo(() => nomesTransicaoUnicos(trocas), [trocas]);

  const ultimaComResposta = useMemo(() => {
    for (let i = trocas.length - 1; i >= 0; i--) if (trocas[i].resposta) return i;
    return -1;
  }, [trocas]);

  const vazio = lido && trocas.length === 0 && !pendente;

  return (
    <>
      <div className={[estilos.pagina, vazio ? estilos.paginaVazia : ""].filter(Boolean).join(" ")}>
        <section aria-label="Conversa com a Lina" className={estilos.conversa}>
          <AnimatePresence mode="popLayout">
            {vazio ? (
              <motion.div key="vazio">
                <EstadoVazio
                  pose={pose}
                  pulso={pulso}
                  inclinada={focado}
                  onEscolher={(p) => void enviar(p, dataRef.current)}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          {lido && !vazio ? (
            <>
              <h1 className="visualmente-oculto">Pergunte à Lina</h1>
              <ol className={estilos.lista} aria-label="Perguntas e respostas">
                {[...trocas.map((t, i) => {
                  const animar = !restauradas.has(t.id);
                  return (
                    <li key={aliasRef.current.get(t.id) ?? t.id} className={estilos.item}>
                      <BolhaPergunta texto={t.pergunta} animar={animar} />
                      {t.resposta ? (
                        <CartaoResposta
                          troca={t}
                          vigencias={vigencias}
                          nomes={nomes}
                          ultima={i === ultimaComResposta}
                          animar={animar}
                          destacar={destacar === t.id}
                          onPerguntar={(p) => void enviar(p, dataRef.current)}
                        />
                      ) : t.erro ? (
                        <motion.div
                          initial={animar ? { opacity: 0, y: reduzir ? 0 : 12 } : false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.28 }}
                        >
                          <CartaoErro
                            codigo={t.erro.codigo}
                            onTentarDeNovo={TEXTOS_ERRO_UI[t.erro.codigo].tentar ? () => refazer(t) : undefined}
                          />
                        </motion.div>
                      ) : null}
                    </li>
                  );
                }),
                pendente ? (
                  <li key={pendente.id} className={estilos.item}>
                    <BolhaPergunta texto={pendente.pergunta} animar />
                    <IndicadorPensando passos={pendente.passos} demorando={pendente.demorando} />
                  </li>
                ) : null]}
              </ol>
            </>
          ) : null}

          <Compositor
            valor={valor}
            onMudar={aoMudarValor}
            onEnviar={() => void enviar(valorRef.current)}
            desabilitado={pendente !== null}
            erroLocal={erroLocal}
            onFoco={aoFocar}
            onDesfoco={aoDesfocar}
            refCampo={campoRef}
            tema={tema}
            seletorData={<ChipData data={data} hoje={hoje} aberto={seletorAberto} onAbrir={() => setSeletorAberto(true)} refChip={chipRef} />}
          />
        </section>

        <div role="status" aria-live="polite" className="visualmente-oculto">
          {anuncio}
        </div>
      </div>

      <SeletorData
        aberto={seletorAberto}
        data={data}
        hoje={hoje}
        onMudar={mudarData}
        onFechar={() => setSeletorAberto(false)}
        ancora={chipRef}
      />
    </>
  );
}
