import { TransicaoPagina } from "@/components/moldura/TransicaoPagina";
import { Conversa } from "@/components/chat/Conversa";
import { dataReferenciaValida, hojeEmFusoPadrao } from "@/lib/contratos";
import { obterVigencias } from "@/lib/paginas/dados";

export const metadata = { title: "Perguntar" };

export default async function Perguntar({
  searchParams,
}: {
  searchParams: Promise<{ data?: string | string[] }>;
}) {
  const sp = await searchParams;
  const dataUrl = typeof sp.data === "string" && dataReferenciaValida(sp.data) ? sp.data : null;
  const hoje = hojeEmFusoPadrao();

  return (
    <TransicaoPagina>
      <main id="conteudo" data-capitulo="coral" tabIndex={-1}>
        <Conversa vigencias={obterVigencias()} dataUrl={dataUrl} hoje={hoje} />
      </main>
    </TransicaoPagina>
  );
}
