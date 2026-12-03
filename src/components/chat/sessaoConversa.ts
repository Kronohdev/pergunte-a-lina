import {
  ACOES,
  CODIGOS_ERRO,
  LIMITE_TROCAS_CONVERSA,
  REGEX_DATA_ISO,
  nomeCurtoDocumento,
  type EstadoLina,
  type RespostaLina,
  type TrocaConversa,
} from "@/lib/contratos";

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function textoNaoVazio(v: unknown): v is string {
  return typeof v === "string" && v.trim() !== "";
}

function respostaValida(v: unknown): boolean {
  if (v === null) return true;
  if (!ehObjeto(v)) return false;
  return (
    (ACOES as readonly unknown[]).includes(v.acao) &&
    typeof v.texto === "string" &&
    typeof v.data_referencia === "string" &&
    REGEX_DATA_ISO.test(v.data_referencia) &&
    Array.isArray(v.citacoes) &&
    v.citacoes.every(
      (c: unknown) =>
        ehObjeto(c) &&
        typeof c.documento_id === "string" &&
        typeof c.numero_item === "string" &&
        typeof c.trecho === "string" &&
        typeof c.versao === "string",
    )
  );
}

function erroValido(v: unknown): boolean {
  if (v === null) return true;
  if (!ehObjeto(v)) return false;
  return v.codigo === "offline" || (CODIGOS_ERRO as readonly unknown[]).includes(v.codigo);
}

function trocaValida(v: unknown): v is TrocaConversa {
  if (!ehObjeto(v)) return false;
  return (
    textoNaoVazio(v.id) &&
    textoNaoVazio(v.pergunta) &&
    typeof v.data_referencia === "string" &&
    REGEX_DATA_ISO.test(v.data_referencia) &&
    "resposta" in v &&
    respostaValida(v.resposta) &&
    "erro" in v &&
    erroValido(v.erro) &&
    typeof v.criado_em === "string"
  );
}

/** Lê o JSON do sessionStorage. Inválido ou de forma errada vira []; itens malformados são descartados. */
export function lerConversa(bruto: string | null): TrocaConversa[] {
  if (!bruto) return [];
  let dados: unknown;
  try {
    dados = JSON.parse(bruto);
  } catch {
    return [];
  }
  if (!Array.isArray(dados)) return [];
  return dados.filter(trocaValida).slice(-LIMITE_TROCAS_CONVERSA);
}

export function adicionarTroca(lista: TrocaConversa[], t: TrocaConversa): TrocaConversa[] {
  return [...lista, t].slice(-LIMITE_TROCAS_CONVERSA);
}

const ALFABETO = "abcdefghijklmnopqrstuvwxyz0123456789";

export function novoIdLocal(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let saida = "local-";
  for (const b of bytes) saida += ALFABETO[b % ALFABETO.length];
  return saida;
}

export function chaveCitacao(trocaId: string, indice: number): string {
  return `${trocaId}#${indice}`;
}

/** Só a ÚLTIMA ocorrência de cada par documento+item recebe nome de ViewTransition (nomes repetidos quebram a transição). */
export function nomesTransicaoUnicos(trocas: TrocaConversa[]): Map<string, string> {
  const ultima = new Map<string, string>();
  for (const troca of trocas) {
    troca.resposta?.citacoes.forEach((c, i) => {
      const nome = "cit-" + c.documento_id + "-" + c.numero_item.replace(/\./g, "-");
      ultima.set(nome, chaveCitacao(troca.id, i));
    });
  }
  const mapa = new Map<string, string>();
  for (const [nome, chave] of ultima) mapa.set(chave, nome);
  return mapa;
}

export function estadoDaResposta(r: RespostaLina): EstadoLina {
  if (r.acao === "responder") return "respondido";
  if (r.acao === "abster_e_encaminhar") return "encaminhado";
  return "recusado";
}

const CARIMBO_POR_ESTADO: Record<string, string> = {
  respondido: "Respondido com fonte",
  encaminhado: "Encaminhado a uma pessoa",
  recusado: "Instrução recusada",
};

export function textoAnuncio(r: RespostaLina): string {
  const carimbo = CARIMBO_POR_ESTADO[estadoDaResposta(r)];
  const texto = r.texto.trim().replace(/\*\*/g, "");
  let saida = `Resposta da Lina. ${carimbo}. ${texto}${/[.!?…]$/.test(texto) ? "" : "."}`;
  const c = r.citacoes[0];
  if (c) saida += ` Fonte: ${nomeCurtoDocumento(c)} versão ${c.versao}, item ${c.numero_item}.`;
  return saida;
}
