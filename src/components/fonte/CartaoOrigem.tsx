"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Carimbo, type TipoCarimbo } from "@/components/ui/Carimbo";
import { CHAVES_SESSAO, type TrocaConversa } from "@/lib/contratos";
import { useArranjoFonte } from "./ArranjoFonte";
import estilos from "./CartaoOrigem.module.css";

const semAssinatura = () => () => {};

function lerBruto(): string | null {
  try {
    return window.sessionStorage.getItem(CHAVES_SESSAO.conversa);
  } catch {
    return null;
  }
}
const lerServidor = (): string | null => null;

function tipoDaTroca(t: TrocaConversa): TipoCarimbo | null {
  if (!t.resposta) return null;
  if (t.resposta.acao === "responder") return "ok";
  if (t.resposta.acao === "abster_e_encaminhar") return "pessoa";
  return "recusa";
}

/** Cartão com a pergunta de origem, lida do sessionStorage depois de montar (nada vem do servidor). */
export function CartaoOrigem({ de }: { de: string }) {
  const { cartaoRef } = useArranjoFonte();
  const bruto = useSyncExternalStore(semAssinatura, lerBruto, lerServidor);

  const troca = useMemo<TrocaConversa | null>(() => {
    if (!bruto) return null;
    try {
      const lista: unknown = JSON.parse(bruto);
      if (!Array.isArray(lista)) return null;
      const achada = lista.find(
        (t): t is TrocaConversa =>
          typeof t === "object" && t !== null && (t as { id?: unknown }).id === de && typeof (t as { pergunta?: unknown }).pergunta === "string",
      );
      return achada ?? null;
    } catch {
      return null;
    }
  }, [bruto, de]);

  const tipo = troca ? tipoDaTroca(troca) : null;

  return (
    <div ref={cartaoRef} className={`papel ${estilos.cartao}`}>
      {troca ? (
        <>
          <p className={estilos.linhaBase}>
            <span className={estilos.rotuloBase}>Você veio da pergunta:</span> {troca.pergunta}
          </p>
          <div className={estilos.completo}>
            <p className={`sobrelinha ${estilos.sobrelinha}`}>Você veio da pergunta</p>
            <p className={estilos.pergunta}>{troca.pergunta}</p>
            {tipo ? <Carimbo tipo={tipo} /> : null}
          </div>
        </>
      ) : (
        <p className={estilos.generico}>Você veio de uma conversa com a Lina.</p>
      )}
    </div>
  );
}
