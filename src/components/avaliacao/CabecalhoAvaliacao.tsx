import { Lina } from "@/components/lina/Lina";
import { NumeroAnimado } from "@/components/ui/NumeroAnimado";
import type { AvaliacaoPublica } from "@/lib/contratos";
import { aprovada, formatarRodada } from "./calculos";
import estilos from "./Avaliacao.module.css";

export function CabecalhoAvaliacao({ avaliacao }: { avaliacao: AvaliacaoPublica }) {
  const { resumo } = avaliacao;
  const ok = aprovada(resumo);
  return (
    <header className={estilos.cabecalho}>
      <div className={estilos.cabecalhoTexto}>
        <p className={`sobrelinha ${estilos.sobrelinha}`}>Avaliação pública</p>
        <h1 className="display display-1 display--menta">
          <NumeroAnimado valor={resumo.total_perguntas} rotuloLeitor={String(resumo.total_perguntas)} /> perguntas.{" "}
          <em>Esta é a nota.</em>
        </h1>
        <p className={estilos.meta}>
          <span className="mono">
            {formatarRodada(avaliacao.criado_em)} · {avaliacao.modelo} · base {avaliacao.versao_base}
          </span>
          <span className={`mono ${estilos.seloTracejado}`}>rodada real · base fictícia</span>
        </p>
      </div>
      <div className={estilos.cabecalhoLina}>
        {!ok ? (
          <p className={`papel ${estilos.balao}`}>Os erros aparecem aqui também.</p>
        ) : null}
        <div className={estilos.linaCabecalho}>
          <Lina pose={ok ? "comemorando" : "explicando"} altura={220} animacao="respirar" />
        </div>
      </div>
    </header>
  );
}
