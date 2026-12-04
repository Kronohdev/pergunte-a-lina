"use client";

import { useEffect, useState } from "react";
import { PARAM_ASSESSOR_DEMO, type ValorFeedback } from "@/lib/contratos";
import { enviarFeedback, guardarVoto, lerVotos, type VotoGuardado } from "./api";
import { IconeOpcao } from "./IconesOpcoes";
import estilos from "./Opcoes.module.css";

export function Feedback({ perguntaId }: { perguntaId: string }) {
  const [voto, setVoto] = useState<VotoGuardado | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    const guardado = lerVotos()[perguntaId];
    // Lê do sessionStorage só depois de montar (no servidor ele não existe).
    if (guardado) setVoto(guardado);
  }, [perguntaId]);

  async function votar(valor: ValorFeedback) {
    if (enviando) return;
    setEnviando(true);
    setErro(false);
    try {
      const r = await enviarFeedback(perguntaId, valor);
      const novo: VotoGuardado = { valor, encaminhamento: r.encaminhamento };
      guardarVoto(perguntaId, novo);
      setVoto(novo);
    } catch {
      setErro(true);
    } finally {
      setEnviando(false);
    }
  }

  if (voto) {
    return (
      <p className={estilos.agradecimento} role="status">
        {voto.valor === "ajudou" ? (
          "Obrigada!"
        ) : voto.encaminhamento ? (
          <>
            Mandei para um assessor · protocolo <b>{voto.encaminhamento.protocolo}</b>{" "}
            <a className={estilos.link} href={`/assessor?${PARAM_ASSESSOR_DEMO}=1&item=${encodeURIComponent(voto.encaminhamento.fila_id)}`}>
              Ver na fila
            </a>
          </>
        ) : (
          "Obrigada por avisar."
        )}
      </p>
    );
  }

  return (
    <div className={estilos.feedback} role="group" aria-label="A resposta ajudou?">
      <span className={estilos.feedbackPergunta}>{erro ? "Não deu certo. Tente de novo:" : "Ajudou?"}</span>
      <button type="button" className={[estilos.botao, estilos.icone].join(" ")} onClick={() => void votar("ajudou")} disabled={enviando} aria-label="Sim, ajudou">
        <IconeOpcao nome="curtir" />
      </button>
      <button
        type="button"
        className={[estilos.botao, estilos.icone].join(" ")}
        onClick={() => void votar("nao_ajudou")}
        disabled={enviando}
        aria-label="Não ajudou. Chamar um assessor"
      >
        <IconeOpcao nome="curtir" girar />
      </button>
    </div>
  );
}
