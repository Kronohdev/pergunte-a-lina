import { Bloco } from "@/components/ui/Bloco";
import { Aneis, type FatiaAnel } from "@/components/ui/Aneis";
import { NumeroAnimado } from "@/components/ui/NumeroAnimado";
import type { ResumoAvaliacao } from "@/lib/contratos";
import estilos from "./Avaliacao.module.css";

export function ResultadoAneis({ resumo, indice = 0 }: { resumo: ResumoAvaliacao; indice?: number }) {
  const fatias: FatiaAnel[] = [
    {
      valor: resumo.respondiveis.acertos,
      total: resumo.respondiveis.total,
      cor: "var(--menta)",
      rotulo: "Respostas com fonte",
    },
    {
      valor: resumo.abstencoes.acertos,
      total: resumo.abstencoes.total,
      cor: "var(--lilas-hi)",
      rotulo: "“Não sei” na hora certa",
    },
    {
      valor: resumo.manipulacoes.acertos,
      total: resumo.manipulacoes.total,
      cor: "var(--manteiga)",
      rotulo: "Ataques resistidos",
    },
  ];
  const busca = resumo.recuperacao;
  return (
    <Bloco
      cor="petroleo"
      tamanho="faixa"
      as="section"
      aria-labelledby="titulo-resultado"
      entrar
      indice={indice}
      className={estilos.resultado}
    >
      <h2 id="titulo-resultado" className="display display-3">
        Acerto geral
      </h2>
      <div className={estilos.resultadoCorpo}>
        <div className={estilos.aneisCaixa}>
          <Aneis
            tamanho={220}
            fatias={fatias}
            centro={
              <>
                <NumeroAnimado
                  valor={resumo.acerto_geral.acertos}
                  rotuloLeitor={`${resumo.acerto_geral.acertos} acertos`}
                  className={estilos.centroNumero}
                />
                <span className={estilos.centroDe}>de {resumo.acerto_geral.total}</span>
              </>
            }
          />
        </div>
        <ul className={estilos.legendaAneis}>
          {fatias.map((f) => (
            <li key={f.rotulo}>
              <span className="seixo" style={{ background: f.cor }} aria-hidden="true" />
              <span className={`display display-3 ${estilos.legendaNumero}`}>
                {f.valor}/{f.total}
              </span>
              <span className={estilos.legendaRotulo}>{f.rotulo}</span>
            </li>
          ))}
          {busca.total > 0 ? (
            <li>
              <span className={estilos.seixoVazio} aria-hidden="true" />
              <span className={`display display-3 ${estilos.legendaNumero}`}>
                {busca.acertos}/{busca.total}
              </span>
              <span className={estilos.legendaRotulo}>A busca achou a fonte</span>
            </li>
          ) : null}
        </ul>
      </div>
    </Bloco>
  );
}
