"use client";

import { TEXTOS_ERRO_UI, type CodigoErro } from "@/lib/contratos";
import { Botao } from "./Botao";
import { Icone } from "./Icone";
import estilos from "./CartaoErro.module.css";

export function CartaoErro({
  codigo,
  onTentarDeNovo,
  className,
}: {
  codigo: CodigoErro | "offline";
  onTentarDeNovo?: () => void;
  className?: string;
}) {
  const { titulo, texto, tentar } = TEXTOS_ERRO_UI[codigo];
  return (
    <div role="alert" className={["papel", estilos.ficha, className ?? ""].filter(Boolean).join(" ")}>
      <div className={estilos.corpo}>
        <Icone nome="alerta" tamanho={28} className={estilos.icone} />
        <div className={estilos.textos}>
          <p className={estilos.titulo}>{titulo}</p>
          <p className={estilos.texto}>{texto}</p>
          {tentar && onTentarDeNovo ? (
            <Botao variante="creme" tamanho="p" icone="recarregar" onClick={onTentarDeNovo}>
              Tentar de novo
            </Botao>
          ) : null}
        </div>
      </div>
    </div>
  );
}
