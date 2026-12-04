"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface ResultadoVoz {
  isFinal: boolean;
  0: { transcript: string };
}
interface EventoVoz {
  resultIndex: number;
  results: ArrayLike<ResultadoVoz>;
}
interface Reconhecedor {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: EventoVoz) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type FabricaReconhecedor = new () => Reconhecedor;

function fabrica(): FabricaReconhecedor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: FabricaReconhecedor; webkitSpeechRecognition?: FabricaReconhecedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const semAssinatura = () => () => {};

/** Suporte medido só no navegador (no servidor e na hidratação vale false, então o botão nasce depois). */
export function useSuporteDitado(): boolean {
  return useSyncExternalStore(semAssinatura, () => fabrica() !== null, () => false);
}

export function useSuporteFala(): boolean {
  return useSyncExternalStore(
    semAssinatura,
    () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined",
    () => false,
  );
}

/** Ditado: preenche o campo, nunca envia. `base` é o texto que já estava no campo. */
export function useDitado(onTexto: (texto: string) => void) {
  const [ouvindo, setOuvindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ref = useRef<Reconhecedor | null>(null);
  const cb = useRef(onTexto);
  useEffect(() => {
    cb.current = onTexto;
  });

  const parar = useCallback(() => {
    ref.current?.stop();
  }, []);

  const iniciar = useCallback((base: string) => {
    const F = fabrica();
    if (!F) return;
    setErro(null);
    const r = new F();
    r.lang = "pt-BR";
    r.continuous = false;
    r.interimResults = true;
    const prefixo = base.trim() === "" ? "" : base.replace(/\s+$/, "") + " ";
    r.onresult = (e) => {
      let texto = "";
      for (let i = 0; i < e.results.length; i++) texto += e.results[i][0].transcript;
      cb.current(prefixo + texto.trim());
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setErro("Libere o microfone no navegador para falar.");
      else if (e.error === "no-speech") setErro("Não ouvi nada. Tente de novo.");
      else if (e.error !== "aborted") setErro("Não consegui ouvir agora. Escreva a pergunta, se preferir.");
    };
    r.onend = () => {
      setOuvindo(false);
      ref.current = null;
    };
    ref.current = r;
    try {
      r.start();
      setOuvindo(true);
    } catch {
      setErro("Não consegui ligar o microfone.");
    }
  }, []);

  useEffect(
    () => () => {
      ref.current?.abort();
    },
    [],
  );

  return { ouvindo, erro, iniciar, parar };
}

/** Voz pt-BR (a lista de vozes pode chegar atrasada em alguns navegadores). */
function escolherVoz(): SpeechSynthesisVoice | undefined {
  const vozes = window.speechSynthesis.getVoices();
  return vozes.find((v) => v.lang.toLowerCase() === "pt-br") ?? vozes.find((v) => v.lang.toLowerCase().startsWith("pt"));
}

export function pararFala() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

/** Texto limpo para ler em voz alta (sem marcas de negrito). */
export function textoParaFala(texto: string): string {
  return texto.replace(/\*\*/g, "").replace(/\s*\n+\s*/g, ". ").replace(/\.\./g, ".");
}

/** Leitura em voz alta; só uma por vez, e para sozinha ao sair da tela. */
export function useFala(texto: string) {
  const [falando, setFalando] = useState(false);
  const meu = useRef<SpeechSynthesisUtterance | null>(null);

  const parar = useCallback(() => {
    if (meu.current) {
      meu.current.onend = null;
      meu.current.onerror = null;
      meu.current = null;
      pararFala();
    }
    setFalando(false);
  }, []);

  const falar = useCallback(() => {
    pararFala();
    const u = new SpeechSynthesisUtterance(textoParaFala(texto));
    u.lang = "pt-BR";
    const voz = escolherVoz();
    if (voz) u.voice = voz;
    u.rate = 1;
    const fim = () => {
      if (meu.current === u) {
        meu.current = null;
        setFalando(false);
      }
    };
    u.onend = fim;
    u.onerror = fim;
    meu.current = u;
    setFalando(true);
    window.speechSynthesis.speak(u);
  }, [texto]);

  // Troca de texto (ex.: "mais simples") ou saída da tela: para a leitura.
  useEffect(
    () => () => {
      if (meu.current) {
        meu.current.onend = null;
        meu.current.onerror = null;
        meu.current = null;
        pararFala();
        setFalando(false);
      }
    },
    [texto],
  );

  return { falando, falar, parar };
}
