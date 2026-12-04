"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DURACOES, type RespostaLina, type TrocaConversa } from "@/lib/contratos";
import { baixarTxt, montarComprovante } from "./comprovante";
import { IconeOpcao } from "./IconesOpcoes";
import estilos from "./Opcoes.module.css";

interface Props {
  troca: TrocaConversa;
  resposta: RespostaLina;
  texto: string;
  onFechar: () => void;
}

export function PainelComprovante({ troca, resposta, texto, onFechar }: Props) {
  const reduzir = useReducedMotion();
  const raiz = useRef<HTMLElement>(null);
  useEffect(() => {
    raiz.current?.scrollIntoView({ block: "nearest", behavior: reduzir ? "auto" : "smooth" });
  }, [reduzir]);
  const [conteudo] = useState(() => montarComprovante(troca, resposta, texto));
  const [aviso, setAviso] = useState("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(conteudo);
      setAviso("Comprovante copiado.");
    } catch {
      setAviso("Não consegui copiar. Use o botão Baixar.");
    }
  }

  function baixar() {
    baixarTxt(conteudo, `comprovante-lina-${troca.id.slice(0, 12)}.txt`);
    setAviso("Arquivo baixado.");
  }

  return (
    <motion.section
      ref={raiz}
      className={["papel", estilos.painel].join(" ")}
      aria-label="Comprovante da resposta"
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduzir ? 0 : -6, transition: { duration: DURACOES.rapida } }}
      transition={{ duration: DURACOES.media }}
    >
      <div className={estilos.painelCabeca}>
        <h4 className={estilos.painelTitulo}>Comprovante</h4>
        <button type="button" className={estilos.fechar} onClick={onFechar} aria-label="Fechar comprovante">
          <IconeOpcao nome="x" />
        </button>
      </div>
      <pre className={estilos.comprovante} tabIndex={0} aria-label="Texto do comprovante">
        {conteudo}
      </pre>
      <div className={estilos.acoesPainel}>
        <button type="button" className={estilos.botao} onClick={() => void copiar()}>
          <IconeOpcao nome="copiar" />
          <span>Copiar</span>
        </button>
        <button type="button" className={estilos.botao} onClick={baixar}>
          <IconeOpcao nome="baixar" />
          <span>Baixar</span>
        </button>
        <span className={estilos.aviso} role="status">
          {aviso}
        </span>
      </div>
    </motion.section>
  );
}
