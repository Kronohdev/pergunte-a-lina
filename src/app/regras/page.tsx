import { CabecalhoRegras } from "@/components/regras/CabecalhoRegras";
import { OQueMudou } from "@/components/regras/OQueMudou";
import { PainelRegras } from "@/components/regras/PainelRegras";
import type { FamiliaRegras } from "@/components/regras/tipos";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import {
  NOMES_CURTOS_FAMILIA,
  ORDEM_FAMILIAS,
  dataReferenciaValida,
  hojeEmFusoPadrao,
  tituloSemFicticio,
  type DocumentoManifesto,
} from "@/lib/contratos";
import { obterManifesto } from "@/lib/paginas/dados";

export const metadata = { title: "Regras" };

function primeiro(v: string | string[] | undefined): string | null {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.find((x): x is string => typeof x === "string") ?? null;
  return null;
}

function posicao(familia: string): number {
  const i = ORDEM_FAMILIAS.indexOf(familia);
  return i === -1 ? Number.MAX_SAFE_INTEGER : i;
}

function agrupar(docs: DocumentoManifesto[]): FamiliaRegras[] {
  const mapa = new Map<string, DocumentoManifesto[]>();
  for (const d of docs) {
    const lista = mapa.get(d.familia) ?? [];
    lista.push(d);
    mapa.set(d.familia, lista);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => {
      const pa = posicao(a);
      const pb = posicao(b);
      return pa !== pb ? pa - pb : a.localeCompare(b, "pt-BR");
    })
    .map(([familia, versoes]) => {
      const ordenadas = [...versoes].sort((a, b) => a.vigencia_inicio.localeCompare(b.vigencia_inicio));
      return {
        familia,
        rotulo: NOMES_CURTOS_FAMILIA[familia] ?? tituloSemFicticio(ordenadas[0].titulo),
        versoes: ordenadas,
      };
    });
}

export default async function Regras({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const consulta = await searchParams;
  const hoje = hojeEmFusoPadrao();
  const dataPedida = primeiro(consulta.data);
  const dataInicial = dataReferenciaValida(dataPedida) ? dataPedida : hoje;
  const familiaDestacada = primeiro(consulta.familia);
  const docs = obterManifesto().documentos;
  const familias = agrupar(docs);

  return (
    <TransicaoPagina>
      <main id="conteudo" data-capitulo="ceu" tabIndex={-1}>
        <CabecalhoRegras />
        <PainelRegras
          familias={familias}
          dataInicial={dataInicial}
          hoje={hoje}
          familiaDestacada={familiaDestacada}
        >
          <OQueMudou docs={docs} hoje={hoje} />
        </PainelRegras>
      </main>
    </TransicaoPagina>
  );
}
