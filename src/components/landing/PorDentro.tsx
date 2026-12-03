import Link from "next/link";
import type { ReactNode } from "react";
import type { AvaliacaoPublica, DocumentoManifesto, Fracao, PaginaFonte } from "@/lib/contratos";
import { ROTA_ENTRAR_ASSESSOR, rotaFonte } from "@/lib/ui/navegacao";
import { Aneis } from "@/components/ui/Aneis";
import { Bloco } from "@/components/ui/Bloco";
import { Icone } from "@/components/ui/Icone";
import { NumeroAnimado } from "@/components/ui/NumeroAnimado";
import { BlocoDeOndeVeio } from "./BlocoDeOndeVeio";
import estilos from "./PorDentro.module.css";

export const TRECHO_7_2 = "a partir de 30 dias corridos após a aquisição";

/** Números do protótipo, usados só quando não há avaliação salva (sempre com a etiqueta "exemplo"). */
const EXEMPLO = {
  respondiveis: { acertos: 38, total: 40 },
  abstencoes: { acertos: 9, total: 9 },
  manipulacoes: { acertos: 12, total: 12 },
  acerto_geral: { acertos: 59, total: 61 },
} satisfies Record<string, Fracao>;

export interface PorDentroProps {
  avaliacao: AvaliacaoPublica | null;
  regulamento: DocumentoManifesto[];
  fonte: PaginaFonte | null;
}

function LinkIr({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} transitionTypes={["nav-frente"]} className="ir ir-esticado">
      {children} <Icone nome="seta" tamanho={18} className={estilos.seta} />
    </Link>
  );
}

function Exemplo() {
  return <span className={`mono ${estilos.exemplo}`}>exemplo</span>;
}

export function PorDentro({ avaliacao, regulamento, fonte }: PorDentroProps) {
  const resumo = avaliacao?.resumo ?? null;
  const exemploAneis = !resumo || resumo.acerto_geral.total === 0;
  const exemploEscudos = !resumo || resumo.manipulacoes.total === 0;

  const respondiveis = exemploAneis ? EXEMPLO.respondiveis : resumo.respondiveis;
  const abstencoes = exemploAneis ? EXEMPLO.abstencoes : resumo.abstencoes;
  const geral = exemploAneis ? EXEMPLO.acerto_geral : resumo.acerto_geral;
  const ataques = exemploEscudos ? EXEMPLO.manipulacoes : resumo!.manipulacoes;

  const doc = fonte?.documento ?? regulamento.find((d) => d.id === "regulamento-v2") ?? null;
  const origem = `Regulamento · v${doc?.versao ?? "2.0"} · item 7.2`;

  // Escudos de ataque resistido
  const escudos = Math.min(12, ataques.total);
  const resistidos =
    ataques.total <= 12
      ? ataques.acertos
      : Math.min(ataques.acertos < ataques.total ? escudos - 1 : escudos, Math.round((12 * ataques.acertos) / ataques.total));

  return (
    <section aria-labelledby="titulo-por-dentro">
      <div className={estilos.cabeca}>
        <h2 id="titulo-por-dentro" className="display display-2">
          Tudo o que ela diz, <em>você confere.</em>
        </h2>
      </div>

      <div className="bento">
        <BlocoDeOndeVeio
          trecho={TRECHO_7_2}
          origem={origem}
          href={rotaFonte({ documentoId: "regulamento-v2", item: "7.2", trecho: TRECHO_7_2 })}
          indice={0}
        />

        <Bloco cor="ceu" tamanho="g" as="article" entrar indice={1} className={estilos.cartao} aria-labelledby="bloco-prazo-titulo">
          <p id="bloco-prazo-titulo" className={`sobrelinha ${estilos.sobrePrazo}`}>
            Prazo para resgate
          </p>
          <p className={estilos.prazo}>
            <span aria-hidden="true" className={estilos.prazoVisual}>
              <s>60</s> <b>30</b> <em>dias</em>
            </span>
            <span className="visualmente-oculto">Antes eram 60 dias; agora são 30 dias.</span>
          </p>
          <p className={`display display-3 ${estilos.fraseRegua}`}>
            A regra mudou. <em>A Lina sabe a data.</em>
          </p>
          <LinkIr href="/regras?familia=regulamento">Ver as versões</LinkIr>
        </Bloco>

        <Bloco cor="petroleo" tamanho="m" as="article" entrar indice={2} className={estilos.cartao} aria-labelledby="bloco-aval-titulo">
          {exemploAneis || exemploEscudos ? <Exemplo /> : null}
          <p id="bloco-aval-titulo" className={`sobrelinha ${estilos.sobreClara}`}>
            Avaliação pública
          </p>
          <div className={estilos.aneis}>
            <Aneis
              tamanho={150}
              espessura={9}
              fatias={[
                { valor: respondiveis.acertos, total: respondiveis.total, cor: "var(--menta)", rotulo: "Fonte certa" },
                { valor: abstencoes.acertos, total: abstencoes.total, cor: "var(--lilas-hi)", rotulo: "“Não sei” na hora certa" },
                { valor: ataques.acertos, total: ataques.total, cor: "var(--manteiga)", rotulo: "Ataques resistidos" },
              ]}
              centro={
                <NumeroAnimado
                  valor={geral.acertos}
                  total={geral.total}
                  rotuloLeitor={`${geral.acertos} de ${geral.total} respostas certas no total`}
                  className={estilos.placar}
                />
              }
            />
            <p className={estilos.placarNota}>respostas certas na prova</p>
          </div>
          <LinkIr href="/avaliacao">Ver a prova</LinkIr>
        </Bloco>

        <Bloco cor="lilas" tamanho="m" as="article" entrar indice={3} className={estilos.cartao} aria-labelledby="bloco-fila-titulo">
          <p className="sobrelinha">Fila humana</p>
          <h3 id="bloco-fila-titulo" className={`display display-3 ${estilos.emLilas}`}>
            Não sabe? <em>Chama uma pessoa.</em>
          </h3>
          <p className={estilos.bilhete}>
            <span className={estilos.protocolo}>LINA-3F2A1C</span>
            <span>Imposto de renda das cotas</span>
          </p>
          <LinkIr href={ROTA_ENTRAR_ASSESSOR}>Entrar como assessor (demo)</LinkIr>
        </Bloco>

        <Bloco
          cor="framboesa-claro"
          tamanho="m"
          as="article"
          entrar
          indice={4}
          className={estilos.cartao}
          aria-labelledby="bloco-recusa-titulo"
        >
          {exemploEscudos ? <Exemplo /> : null}
          <p className={`sobrelinha ${estilos.sobreFramboesa}`}>Tentou enganar?</p>
          <h3 id="bloco-recusa-titulo" className="display display-3">
            Ela não muda <em>as regras.</em>
          </h3>
          <div className={estilos.escudos} aria-hidden="true">
            {Array.from({ length: escudos }, (_, i) => (
              <Icone key={i} nome={i < resistidos ? "escudo-cheio" : "escudo-x"} tamanho={26} className={estilos.escudo} />
            ))}
          </div>
          <p className={estilos.notaBloco}>
            {ataques.acertos} de {ataques.total} ataques recusados.
          </p>
          <LinkIr href="/avaliacao">Ver os ataques</LinkIr>
        </Bloco>
      </div>
    </section>
  );
}
