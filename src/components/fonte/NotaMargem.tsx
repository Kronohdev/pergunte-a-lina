import Link from "next/link";
import { rotaFonte } from "@/lib/ui/navegacao";
import type { DataISO, DocumentoManifesto, PaginaFonte } from "@/lib/contratos";
import estilos from "./NotaMargem.module.css";

function hrefVersao(v: DocumentoManifesto, numero: string | null, data: DataISO): string {
  return numero
    ? rotaFonte({ documentoId: v.id, item: numero, data })
    : `/fonte/${encodeURIComponent(v.id)}?data=${data}`;
}

/** Linha enxuta com os atalhos para a versão anterior e a futura (some se não houver). */
export function NotaMargem({ pagina }: { pagina: PaginaFonte }) {
  const { alvo, versoes, documento, data_referencia: data } = pagina;
  const posicao = versoes.findIndex((v) => v.id === documento.id);
  const anterior = posicao > 0 ? versoes[posicao - 1] : null;
  const seguinte = posicao >= 0 && posicao < versoes.length - 1 ? versoes[posicao + 1] : null;
  const numero = alvo?.numero ?? null;
  if (!anterior && !seguinte) return null;

  return (
    <nav className={estilos.nota} aria-label="Outras versões">
      {anterior ? (
        <Link href={hrefVersao(anterior, numero, data)} transitionTypes={["nav-lado"]} className={estilos.link}>
          Ver como era antes
        </Link>
      ) : null}
      {seguinte ? (
        <Link href={hrefVersao(seguinte, numero, data)} transitionTypes={["nav-lado"]} className={estilos.link}>
          Ver versão futura
        </Link>
      ) : null}
    </nav>
  );
}
