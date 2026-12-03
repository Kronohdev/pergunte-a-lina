import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArranjoFonte } from "@/components/fonte/ArranjoFonte";
import { BarraVoltarBase, LinhaVoltar } from "@/components/fonte/LinhaVoltar";
import { CabecalhoDocumento } from "@/components/fonte/CabecalhoDocumento";
import { CartaoOrigem } from "@/components/fonte/CartaoOrigem";
import { FolhaDocumento } from "@/components/fonte/FolhaDocumento";
import { NotaMargem } from "@/components/fonte/NotaMargem";
import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import { tituloSemFicticio } from "@/lib/contratos";
import { obterPaginaFonte } from "@/lib/paginas/dados";
import estilos from "./page.module.css";

type Props = {
  params: Promise<{ doc: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Parâmetros de busca podem vir como lista: vale só o primeiro valor string. */
function primeiro(v: string | string[] | undefined): string | null {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.find((x): x is string => typeof x === "string") ?? null;
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params;
  const pagina = await obterPaginaFonte(doc, {});
  if (!pagina) return { title: "Documento não encontrado" };
  return { title: `${tituloSemFicticio(pagina.documento.titulo)}, versão ${pagina.documento.versao}` };
}

export default async function Fonte({ params, searchParams }: Props) {
  const { doc } = await params;
  const consulta = await searchParams;

  const item = primeiro(consulta.item);
  const trecho = primeiro(consulta.trecho);
  const data = primeiro(consulta.data);
  const deBruto = primeiro(consulta.de);
  const de = deBruto !== null && /^[A-Za-z0-9_-]{1,64}$/.test(deBruto) ? deBruto : null;

  const pagina = await obterPaginaFonte(doc, { item, trecho, data });
  if (!pagina) notFound();

  const { documento, alvo, itens } = pagina;
  const temFio = de !== null && alvo?.existe === true;

  return (
    <TransicaoPagina>
      <main
        id="conteudo"
        data-capitulo="manteiga"
        tabIndex={-1}
        className={`envelope ${estilos.pagina} ${de ? estilos.comBarra : ""}`}
      >
        <LinhaVoltar de={de} />
        <CabecalhoDocumento
          documento={documento}
          situacao={pagina.situacao}
          data={pagina.data_referencia}
        />
        <NotaMargem pagina={pagina} />

        <ArranjoFonte temFio={temFio}>
          {de ? (
            <div className={estilos.lateral}>
              <CartaoOrigem de={de} />
            </div>
          ) : null}
          <div className={`${estilos.folha} ${de ? "" : estilos.folhaLarga}`}>
            <FolhaDocumento documentoId={documento.id} itens={itens} alvo={alvo} />
          </div>
        </ArranjoFonte>

        {de ? <BarraVoltarBase de={de} /> : null}
      </main>
    </TransicaoPagina>
  );
}
