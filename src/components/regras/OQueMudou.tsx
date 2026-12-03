import { Bloco } from "@/components/ui/Bloco";
import { Botao } from "@/components/ui/Botao";
import { formatarDataBR, nomeCurtoDocumento, type DocumentoManifesto } from "@/lib/contratos";
import estilos from "./OQueMudou.module.css";

/** Um bloco por versão que substitui outra. Sem animação por entrada: o conteúdo sempre aparece. */
export function OQueMudou({ docs, hoje }: { docs: DocumentoManifesto[]; hoje: string }) {
  const mudancas = docs
    .filter((d) => d.substitui !== null)
    .sort((a, b) => a.vigencia_inicio.localeCompare(b.vigencia_inicio));

  if (mudancas.length === 0) return null;

  return (
    <section aria-labelledby="o-que-mudou" className={estilos.secao}>
      <h2 id="o-que-mudou" className={`display display-2 ${estilos.titulo}`}>
        O que mudou
      </h2>
      <div className="bento">
        {mudancas.map((d) => {
          const anterior = docs.find((x) => x.id === d.substitui);
          const nome = nomeCurtoDocumento({ documento_id: d.id, titulo_documento: d.titulo });
          const futura = d.vigencia_inicio > hoje;
          const versaoAnterior = anterior?.versao ?? "anterior";
          return (
            <Bloco key={d.id} cor="ceu" tamanho="m">
              {futura ? <span className={`mono ${estilos.etiqueta}`}>AINDA NÃO VALE</span> : null}
              <p className={`sobrelinha ${estilos.sobrelinha}`}>
                {nome.toLocaleUpperCase("pt-BR")} · {formatarDataBR(d.vigencia_inicio)}
              </p>
              <h3 className={`display display-3 ${estilos.versoes}`}>
                v{versaoAnterior} → <em>v{d.versao}</em>
              </h3>
              {d.resumo_mudancas ? <p className={estilos.resumo}>{d.resumo_mudancas}</p> : null}
              <div className={estilos.botoes}>
                {anterior ? (
                  <Botao
                    href={`/fonte/${encodeURIComponent(anterior.id)}`}
                    variante="creme"
                    tamanho="p"
                    transitionTypes={["nav-frente"]}
                  >
                    Ver v{versaoAnterior}
                  </Botao>
                ) : null}
                <Botao
                  href={`/fonte/${encodeURIComponent(d.id)}`}
                  variante="creme"
                  tamanho="p"
                  transitionTypes={["nav-frente"]}
                >
                  Ver v{d.versao}
                </Botao>
              </div>
            </Bloco>
          );
        })}
      </div>
    </section>
  );
}
