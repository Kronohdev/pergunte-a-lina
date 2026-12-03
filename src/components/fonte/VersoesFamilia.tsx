import Link from "next/link";
import { formatarDataBR, type DataISO, type DocumentoManifesto } from "@/lib/contratos";
import { rotaFonte } from "@/lib/ui/navegacao";
import estilos from "./Listas.module.css";

function periodo(v: DocumentoManifesto): string {
  return v.vigencia_fim
    ? `${formatarDataBR(v.vigencia_inicio)} – ${formatarDataBR(v.vigencia_fim)}`
    : `desde ${formatarDataBR(v.vigencia_inicio)}`;
}

export function VersoesFamilia({
  versoes,
  atualId,
  numeroAlvo,
  data,
}: {
  versoes: DocumentoManifesto[];
  atualId: string;
  numeroAlvo: string | null;
  data: DataISO;
}) {
  return (
    <nav aria-label="Versões deste documento" className={estilos.bloco}>
      <h2 className={`sobrelinha ${estilos.titulo}`}>Versões</h2>
      <ul className={estilos.lista}>
        {versoes.map((v) => {
          const rotulo = `v${v.versao} · ${periodo(v)}`;
          if (v.id === atualId) {
            return (
              <li key={v.id}>
                <span className={`${estilos.link} ${estilos.atual}`} aria-current="true">
                  <span className={`peca cor-menta ${estilos.seixo}`} aria-hidden="true" />
                  <span>
                    <span className="mono">{rotulo}</span>
                    <span className={estilos.estaVersao}>esta versão</span>
                  </span>
                </span>
              </li>
            );
          }
          const href = numeroAlvo
            ? rotaFonte({ documentoId: v.id, item: numeroAlvo, data })
            : `/fonte/${encodeURIComponent(v.id)}?data=${data}`;
          return (
            <li key={v.id}>
              <Link href={href} transitionTypes={["nav-lado"]} className={estilos.link}>
                <span className={estilos.vazio} aria-hidden="true" />
                <span className="mono">{rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
