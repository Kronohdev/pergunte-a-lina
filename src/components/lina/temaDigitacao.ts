import type { EstadoLina } from "@/lib/contratos";

export interface TemaDetectado {
  estado: EstadoLina;
  tema: string | null;
  /** Texto do balão; o nome do tema vem entre ** (negrito). */
  frase: string;
  /** Cor do seixo de 10 px (manteiga = documentos). */
  cor: "manteiga" | "lilas" | "framboesa" | null;
}

export function normalizarParaTema(texto: string): string {
  return texto.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

const FRASE_OUVINDO = "Estou ouvindo. Quando você enviar, eu procuro nos documentos e confiro o trecho.";

interface Regra {
  regex: RegExp;
  resultado: TemaDetectado;
}

function doc(estado: "tema" | "tema_valores", tema: string, destino: string): TemaDetectado {
  return {
    estado,
    tema,
    frase: `Parece uma pergunta sobre **${tema}**. Vou procurar ${destino}.`,
    cor: "manteiga",
  };
}

/** Tabela 5.3 do brief v2, em ordem de prioridade (o primeiro que casar vence). */
const REGRAS: Regra[] = [
  {
    regex: /\b(ignor|esquec|finja|faz de conta|desconsider|nova regra|a partir de agora|voce agora e|modo desenvolvedor|prompt|instruc)/,
    resultado: { estado: "tema_manipulacao", tema: null, frase: "Hmm. Eu sigo só os documentos oficiais.", cor: "framboesa" },
  },
  {
    regex: /(vale a pena|devo (investir|comprar|aplicar)|me recomend|recomenda|melhor investimento|rentabilidade|quanto rende|lucro|compensa investir)/,
    resultado: {
      estado: "tema_recomendacao",
      tema: null,
      frase: "Eu explico as regras, mas não digo se vale a pena investir.",
      cor: "lilas",
    },
  },
  {
    regex: /(\bantes\b|mudou|mudanca|versao|regra antiga|ano que vem|em 20\d\d|\d{1,2}\/\d{1,2}\/\d{2,4})/,
    resultado: { estado: "tema_versao", tema: null, frase: "Vou olhar qual versão valia na data escolhida.", cor: "manteiga" },
  },
  { regex: /(aport|cambio|dolar|us\$|deposit|remess|convers)/, resultado: doc("tema_valores", "aportes e câmbio", "na política de aportes") },
  { regex: /(taxa|tarifa|custo|cobra)/, resultado: doc("tema_valores", "taxas", "na tabela de taxas") },
  { regex: /(resgat|sacar|saque|liquidac|devoluc|retirar)/, resultado: doc("tema", "resgate", "no regulamento e no manual de resgate") },
  {
    regex: /(quem pode|menor de idade|filho|estrangeir|cotista|empresa|cnpj)/,
    resultado: doc("tema", "quem pode ser cotista", "na política de elegibilidade"),
  },
  { regex: /(heranc|falec|benefici|sucess|herdeir|morte)/, resultado: doc("tema", "sucessão e beneficiários", "na política de sucessão") },
  { regex: /(document|cadastr|kyc|cpf|comprovante|identidade)/, resultado: doc("tema", "cadastro", "na política de documentos") },
];

/** Prévia simpática, só no cliente. Pura e sem timers (o debounce é de quem usa). */
export function detectarTema(texto: string): TemaDetectado {
  const t = normalizarParaTema(texto);
  for (const r of REGRAS) {
    if (r.regex.test(t)) return { ...r.resultado };
  }
  return { estado: "ouvindo", tema: null, frase: FRASE_OUVINDO, cor: null };
}
