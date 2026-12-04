"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { DURACOES, MOLAS, TEXTOS_ENCAMINHAMENTO, type RespostaEquipe, type RespostaLina } from "@/lib/contratos";
import { Icone } from "@/components/ui/Icone";
import estilos from "./BilheteEncaminhamento.module.css";

/** Resposta da equipe (painel do assessor, demo) para esta pergunta; recarrega ao voltar para a aba. */
function useRespostaEquipe(filaId: string | null): RespostaEquipe | null {
  const [resposta, setResposta] = useState<RespostaEquipe | null>(null);
  useEffect(() => {
    if (!filaId) return;
    let vivo = true;
    const carregar = async () => {
      try {
        const r = await fetch(`/api/assessor/fila/${encodeURIComponent(filaId)}`, {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!r.ok) return;
        const corpo = (await r.json()) as RespostaEquipe;
        if (vivo) setResposta(corpo);
      } catch {
        // sem rede: o bilhete segue sem a resposta
      }
    };
    void carregar();
    const aoVoltar = () => {
      if (document.visibilityState === "visible") void carregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [filaId]);
  return resposta;
}

/** Bilhete lilás pequeno: protocolo, uma frase curta, a resposta da equipe (quando houver) e o caminho para a fila. */
export function BilheteEncaminhamento({
  encaminhamento,
  animar = false,
}: {
  encaminhamento: NonNullable<RespostaLina["encaminhamento"]>;
  animar?: boolean;
}) {
  const reduzir = useReducedMotion();
  const frase = (TEXTOS_ENCAMINHAMENTO[encaminhamento.motivo] ?? TEXTOS_ENCAMINHAMENTO.erro_interno).frase;
  const equipe = useRespostaEquipe(encaminhamento.fila_id);
  const respondida = equipe?.resposta_assessor ? equipe : null;

  const conteudo = (
    <>
      <div className={estilos.protocolo}>
        <Icone nome="pessoa" tamanho={18} />
        <span className={estilos.rotulo}>Protocolo</span>
        <b className={estilos.codigo}>{encaminhamento.protocolo ?? "registrado"}</b>
      </div>
      <p className={estilos.frase}>{frase}</p>
      {respondida ? (
        <div className={estilos.resposta} role="status">
          <span className={estilos.rotulo}>Resposta da equipe</span>
          <p className={estilos.frase}>{respondida.resposta_assessor}</p>
          {respondida.status === "promovida" ? (
            <span className={estilos.virouFaq}>Virou item da FAQ. Pergunte de novo e a Lina cita.</span>
          ) : null}
        </div>
      ) : null}
      <Link
        href={encaminhamento.fila_id ? `/assessor?demo=1&item=${encaminhamento.fila_id}` : "/assessor"}
        className={estilos.link}
        transitionTypes={["nav-frente"]}
      >
        {encaminhamento.fila_id ? (respondida ? "Ver na fila do assessor" : "Responder como assessor (demo)") : "Como funciona a fila"}
        <Icone nome="seta" tamanho={16} />
      </Link>
    </>
  );

  if (!animar) return <div className={estilos.bilhete}>{conteudo}</div>;

  return (
    <motion.div
      className={estilos.bilhete}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: 14, rotate: 1 }}
      animate={reduzir ? { opacity: 1 } : { opacity: 1, y: 0, rotate: 0 }}
      transition={reduzir ? { duration: DURACOES.media } : { ...MOLAS.massa, delay: 0.5 }}
    >
      {conteudo}
    </motion.div>
  );
}
