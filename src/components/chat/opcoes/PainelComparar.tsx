"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DURACOES, formatarDataBR, nomeCurtoDocumento, type Citacao, type DataISO, type RespostaComparacao } from "@/lib/contratos";
import { comparar } from "./api";
import { IconeOpcao } from "./IconesOpcoes";
import estilos from "./Opcoes.module.css";

interface Props {
  citacoes: Citacao[];
  data: DataISO;
  onFechar: () => void;
}

function Versoes({ dados }: { dados: RespostaComparacao }) {
  if (dados.versoes.length <= 1) {
    return <p className={estilos.semMudanca}>Esta regra não mudou: só existe uma versão dela.</p>;
  }
  return (
    <ul className={estilos.versoes} style={{ ["--n" as string]: dados.versoes.length }}>
      {dados.versoes.map((v) => (
        <li key={v.documento_id} className={[estilos.versao, v.vigente_na_data ? estilos.vigente : ""].filter(Boolean).join(" ")}>
          <div className={estilos.versaoCabeca}>
            <b>Versão {v.versao}</b>
            {v.vigente_na_data ? <span className={estilos.selo}>Vale em {formatarDataBR(dados.data_referencia)}</span> : null}
          </div>
          <p className={estilos.versaoVigencia}>
            {v.vigencia_fim
              ? `vale de ${formatarDataBR(v.vigencia_inicio)} a ${formatarDataBR(v.vigencia_fim)}`
              : `vale desde ${formatarDataBR(v.vigencia_inicio)}`}
          </p>
          {v.texto ? (
            <p className={estilos.versaoTexto}>
              {v.titulo_item ? <b>{v.titulo_item}. </b> : null}
              {v.texto}
            </p>
          ) : (
            <p className={estilos.versaoTexto}>Este item não existe nesta versão.</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function PainelComparar({ citacoes, data, onFechar }: Props) {
  const reduzir = useReducedMotion();
  const raiz = useRef<HTMLElement>(null);
  const [indice, setIndice] = useState(0);
  const [dados, setDados] = useState<RespostaComparacao | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const c = citacoes[indice] ?? citacoes[0];
  useEffect(() => {
    raiz.current?.scrollIntoView({ block: "nearest", behavior: reduzir ? "auto" : "smooth" });
  }, [dados, reduzir]);

  useEffect(() => {
    let vivo = true;
    comparar(c.documento_id, c.numero_item, data)
      .then((d) => {
        if (vivo) setDados(d);
      })
      .catch(() => {
        if (vivo) setFalhou(true);
      });
    return () => {
      vivo = false;
    };
  }, [c.documento_id, c.numero_item, data, tentativa]);

  function escolher(i: number) {
    setIndice(i);
    setDados(null);
    setFalhou(false);
  }

  return (
    <motion.section
      ref={raiz}
      className={["papel", estilos.painel].join(" ")}
      aria-label="Esta regra em outras datas"
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduzir ? 0 : -6, transition: { duration: DURACOES.rapida } }}
      transition={{ duration: DURACOES.media }}
    >
      <div className={estilos.painelCabeca}>
        <h4 className={estilos.painelTitulo}>E se fosse em outra data?</h4>
        <button type="button" className={estilos.fechar} onClick={onFechar} aria-label="Fechar comparação">
          <IconeOpcao nome="x" />
        </button>
      </div>

      {citacoes.length > 1 ? (
        <div className={estilos.abas} role="group" aria-label="Escolha o item">
          {citacoes.map((cit, i) => (
            <button
              key={cit.documento_id + cit.numero_item}
              type="button"
              className={[estilos.aba, i === indice ? estilos.abaAtiva : ""].filter(Boolean).join(" ")}
              aria-pressed={i === indice}
              onClick={() => escolher(i)}
            >
              {nomeCurtoDocumento(cit)} · item {cit.numero_item}
            </button>
          ))}
        </div>
      ) : (
        <p className={estilos.painelItem}>
          {nomeCurtoDocumento(c)} · item {c.numero_item}
        </p>
      )}

      {dados ? (
        <>
          {dados.resumo ? <p className={estilos.resumo}>{dados.resumo}</p> : null}
          <Versoes dados={dados} />
        </>
      ) : falhou ? (
        <p className={estilos.erro} role="alert">
          Não consegui comparar agora.{" "}
          <button
            type="button"
            className={estilos.link}
            onClick={() => {
              setFalhou(false);
              setTentativa((t) => t + 1);
            }}
          >
            Tentar de novo
          </button>
        </p>
      ) : (
        <div className={estilos.esqueleto} role="status" aria-label="Buscando as versões">
          <span />
          <span />
        </div>
      )}
    </motion.section>
  );
}
