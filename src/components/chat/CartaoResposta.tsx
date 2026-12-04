"use client";

import Link from "next/link";
import { ViewTransition, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  DURACOES,
  MOLAS,
  formatarDataBR,
  nomeCurtoDocumento,
  type Citacao,
  type MapaVigencias,
  type TrocaConversa,
  type VigenciaDocumento,
} from "@/lib/contratos";
import { Carimbo, type TipoCarimbo } from "@/components/ui/Carimbo";
import { Icone } from "@/components/ui/Icone";
import { MarcaTexto } from "@/components/ui/MarcaTexto";
import { Lina } from "@/components/lina/Lina";
import { ComoAEquipeTrabalhou } from "@/components/equipe/ComoAEquipeTrabalhou";
import { rotaFonte } from "@/lib/ui/navegacao";
import { BilheteEncaminhamento } from "./BilheteEncaminhamento";
import { TextoResposta } from "./TextoResposta";
import { chaveCitacao } from "./sessaoConversa";
import { BarraOpcoes } from "./opcoes/BarraOpcoes";
import { Relacionadas } from "./opcoes/Relacionadas";
import estilos from "./CartaoResposta.module.css";

export interface CartaoRespostaProps {
  troca: TrocaConversa;
  vigencias: MapaVigencias;
  nomes: Map<string, string>;
  ultima: boolean;
  animar: boolean;
  destacar: boolean;
  /** Envia uma pergunta nova (mesmo fluxo das sugestões). */
  onPerguntar: (pergunta: string) => void;
}

const POR_ACAO = {
  responder: { tipo: "ok", selo: "Com fonte", tom: estilos.ok, cor: "cor-menta" },
  abster_e_encaminhar: { tipo: "pessoa", selo: "Passei para uma pessoa", tom: estilos.pessoa, cor: "cor-lilas" },
  manter_fontes: { tipo: "recusa", selo: "Não mudo as regras", tom: estilos.recusa, cor: "cor-framboesa-claro" },
} as const satisfies Record<string, { tipo: TipoCarimbo; selo: string; tom: string; cor: string }>;

const FRASE_RECUSA = "Eu sigo só os documentos oficiais. Pedidos para ignorar ou mudar as regras não valem aqui.";

function textoVigencia(v: VigenciaDocumento): string {
  return v.fim ? `vale de ${formatarDataBR(v.inicio)} a ${formatarDataBR(v.fim)}` : `vale desde ${formatarDataBR(v.inicio)}`;
}

function LinhaFonte({
  citacao,
  vigencia,
  href,
  nomeTransicao,
  principal,
  animar,
}: {
  citacao: Citacao;
  vigencia?: VigenciaDocumento;
  href: string;
  nomeTransicao?: string;
  principal: boolean;
  animar: boolean;
}) {
  const trecho = citacao.trecho.replace(/\s*\(\.\.\.\)\s*/g, " (…) ");
  const item = <span className={estilos.item}>item {citacao.numero_item}</span>;
  return (
    <div className={estilos.fonte}>
      <p className={estilos.meta}>
        <Icone nome="documento" tamanho={18} />
        <b>{nomeCurtoDocumento(citacao)}</b>
        <span aria-hidden="true">·</span>
        <span>v{citacao.versao}</span>
        <span aria-hidden="true">·</span>
        {nomeTransicao ? (
          <ViewTransition name={nomeTransicao} share="morph" default="none">
            {item}
          </ViewTransition>
        ) : (
          item
        )}
      </p>
      <blockquote className={[estilos.trecho, principal ? "" : estilos.trechoCurto].filter(Boolean).join(" ")}>
        <MarcaTexto animar={animar && principal} atraso={0.5}>
          {trecho}
        </MarcaTexto>
      </blockquote>
      <div className={estilos.rodapeFonte}>
        {vigencia ? <span className={estilos.vigencia}>{textoVigencia(vigencia)}</span> : <span />}
        <Link href={href} className={estilos.abrir} transitionTypes={["nav-frente"]}>
          Abrir documento
          <Icone nome="seta" tamanho={16} />
        </Link>
      </div>
    </div>
  );
}

/** Resposta da Lina: um único cartão claro (texto, fonte compacta, aviso e encaminhamento). */
export function CartaoResposta({ troca, vigencias, nomes, ultima, animar, destacar, onPerguntar }: CartaoRespostaProps) {
  const reduzir = useReducedMotion();
  const [reescrito, setReescrito] = useState<string | null>(null);
  const r = troca.resposta;
  if (!r) return null;

  const info = POR_ACAO[r.acao];
  const inicial = animar ? (reduzir ? { opacity: 0 } : { opacity: 0, y: 16, scaleX: 0.96, scaleY: 0.88 }) : false;
  const final = reduzir ? { opacity: 1 } : { opacity: 1, y: 0, scaleX: 1, scaleY: 1 };

  return (
    <>
    <motion.article
      id={"resposta-" + troca.id}
      className={["papel", estilos.cartao, info.tom, ultima ? estilos.ultima : ""].filter(Boolean).join(" ")}
      style={{ transformOrigin: "0% 0%" }}
      initial={inicial}
      animate={final}
      transition={reduzir ? { duration: DURACOES.media } : MOLAS.massa}
    >
      <h3 className="visualmente-oculto">Resposta da Lina</h3>
      {destacar ? (
        <motion.span
          className={estilos.destaque}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.9 }}
        />
      ) : null}

      <header className={estilos.cabeca}>
        <span className={["peca", info.cor, estilos.avatar].join(" ")} aria-hidden="true">
          <Lina pose={r.pose} altura={86} animacao="nenhuma" className={estilos.avatarLina} />
        </span>
        <Carimbo tipo={info.tipo} animar={animar}>
          {info.selo}
        </Carimbo>
        <span className={estilos.regras}>regras de {formatarDataBR(r.data_referencia)}</span>
      </header>

      <motion.div
        initial={animar ? { opacity: 0, y: reduzir ? 0 : 6 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURACOES.media, delay: animar ? 0.12 : 0 }}
      >
        <motion.div
          key={reescrito ?? "original"}
          initial={reescrito !== null ? { opacity: 0, y: reduzir ? 0 : 4 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURACOES.media }}
        >
          <TextoResposta texto={reescrito ?? r.texto} />
        </motion.div>
      </motion.div>

      {r.aviso ? (
        <p className={estilos.aviso}>
          <Icone nome="info" tamanho={18} />
          <span>{r.aviso}</span>
        </p>
      ) : null}

      {r.citacoes.map((c, i) => {
        const chave = chaveCitacao(troca.id, i);
        return (
          <LinhaFonte
            key={chave}
            citacao={c}
            vigencia={vigencias[c.documento_id]}
            href={rotaFonte({
              documentoId: c.documento_id,
              item: c.numero_item,
              trecho: c.trecho,
              de: troca.id,
              data: r.data_referencia,
            })}
            nomeTransicao={nomes.get(chave)}
            principal={i === 0}
            animar={animar}
          />
        );
      })}

      {r.acao === "abster_e_encaminhar" && r.encaminhamento ? (
        <BilheteEncaminhamento encaminhamento={r.encaminhamento} animar={animar && !reduzir} />
      ) : null}

      {r.acao === "manter_fontes" ? <p className={estilos.recusaFrase}>{FRASE_RECUSA}</p> : null}

      <ComoAEquipeTrabalhou equipe={r.equipe} />
    </motion.article>
    <BarraOpcoes troca={troca} resposta={r} texto={reescrito ?? r.texto} onTexto={setReescrito} />
    {ultima && r.relacionadas && r.relacionadas.length > 0 ? (
      <Relacionadas perguntas={r.relacionadas} onPerguntar={onPerguntar} />
    ) : null}
    </>
  );
}
