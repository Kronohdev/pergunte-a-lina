import { MENSAGENS } from "../src/lib/contratos";
import { carregarCorpusLocal } from "../src/lib/corpus/carregar";
import { ErroCorpus } from "../src/lib/corpus/parser";
import { lerConfigSupabase } from "../src/lib/env";
import { criarClienteSupabase } from "../src/lib/supabase/criar-cliente";

try {
  process.loadEnvFile(".env");
} catch {
  /* sem .env: segue com o ambiente atual */
}

const dataBR = (iso: string) => iso.split("-").reverse().join("/");

function falhar(mensagem: string): never {
  console.error(mensagem);
  process.exit(1);
}

async function principal() {
  const dryRun = process.argv.includes("--dry-run");

  let corpus;
  try {
    corpus = await carregarCorpusLocal();
  } catch (e) {
    if (e instanceof ErroCorpus) falhar(e.message);
    throw e;
  }
  const { manifesto, documentos } = corpus;

  const total = documentos.reduce((soma, d) => soma + d.itens.length, 0);
  console.table(
    documentos.map((d) => ({
      id: d.id,
      versao: d.versao,
      vigencia: d.vigencia_fim
        ? `${dataBR(d.vigencia_inicio)}–${dataBR(d.vigencia_fim)}`
        : `a partir de ${dataBR(d.vigencia_inicio)}`,
      itens: d.itens.length,
    })),
  );
  console.log(`${documentos.length} documentos, ${total} itens (base ${manifesto.versao_base}).`);

  if (dryRun) return;

  const config = lerConfigSupabase();
  if (!config) falhar(MENSAGENS.SUPABASE_AUSENTE);
  const supabase = criarClienteSupabase(config);

  for (const doc of documentos) {
    const { cabecalho, itens, ...campos } = doc;
    void cabecalho;

    const up = await supabase
      .from("documentos")
      .upsert({ ...campos, origem: "corpus" }, { onConflict: "id" });
    if (up.error) falhar(`Falha ao gravar documentos (${doc.id}): ${up.error.message}`);

    const del = await supabase.from("itens").delete().eq("documento_id", doc.id);
    if (del.error) falhar(`Falha ao gravar itens (${doc.id}): ${del.error.message}`);

    const ins = await supabase.from("itens").insert(
      itens.map((i) => ({ documento_id: doc.id, numero: i.numero, titulo: i.titulo, texto: i.texto })),
    );
    if (ins.error) falhar(`Falha ao gravar itens (${doc.id}): ${ins.error.message}`);
  }

  // Limpeza: documentos do corpus que saíram do manifesto (não toca em faq_promovida).
  const ids = documentos.map((d) => `"${d.id}"`).join(",");
  const limpeza = await supabase
    .from("documentos")
    .delete()
    .eq("origem", "corpus")
    .not("id", "in", `(${ids})`);
  if (limpeza.error) falhar(`Falha ao gravar documentos (limpeza): ${limpeza.error.message}`);

  console.log(`Seed concluído: ${documentos.length} documentos, ${total} itens (base ${manifesto.versao_base}).`);
}

principal().catch((e) => {
  console.error(e instanceof Error ? e.message : "Erro inesperado no seed.");
  process.exit(1);
});
