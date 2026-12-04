import { formatarDataBR, nomeCurtoDocumento, type RespostaLina, type TrocaConversa } from "@/lib/contratos";

export const MARCA_FICTICIO = "FICTÍCIO — demonstração, não é recomendação de investimento.";

function limpar(texto: string): string {
  return texto.replace(/\*\*/g, "").trim();
}

/** Comprovante em texto puro, montado no navegador. `texto` é o que a pessoa está vendo na tela. */
export function montarComprovante(troca: TrocaConversa, r: RespostaLina, texto: string, agora = new Date()): string {
  const linhas: string[] = [];
  linhas.push("PERGUNTE À LINA — COMPROVANTE DA RESPOSTA");
  linhas.push(MARCA_FICTICIO);
  linhas.push("");
  linhas.push("Pergunta:");
  linhas.push(troca.pergunta.trim());
  linhas.push("");
  linhas.push("Resposta da Lina:");
  linhas.push(limpar(texto));
  linhas.push("");
  if (r.citacoes.length > 0) {
    linhas.push("Fontes:");
    r.citacoes.forEach((c, i) => {
      linhas.push(`${i + 1}. ${nomeCurtoDocumento(c)}, versão ${c.versao}, item ${c.numero_item}`);
      linhas.push(`   "${c.trecho.replace(/\s+/g, " ").trim()}"`);
    });
    linhas.push("");
  }
  linhas.push(`Data de referência das regras: ${formatarDataBR(r.data_referencia)}`);
  linhas.push(`Gerado em: ${agora.toLocaleDateString("pt-BR")} às ${agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`);
  if (r.pergunta_id) linhas.push(`Identificador da pergunta: ${r.pergunta_id}`);
  if (r.encaminhamento?.protocolo) linhas.push(`Protocolo: ${r.encaminhamento.protocolo}`);
  linhas.push("");
  linhas.push(MARCA_FICTICIO);
  return linhas.join("\n");
}

export function baixarTxt(conteudo: string, nome: string) {
  const blob = new Blob([conteudo], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
