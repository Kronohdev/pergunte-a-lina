import { familiaDoDocumentoId, type Citacao } from "../contratos";
import { normalizarTexto } from "../nucleo/normalizar";

/**
 * Perguntas relacionadas, sem LLM. Lista curada de perguntas que a base (FICTÍCIA) responde bem,
 * tiradas do conjunto de DESENVOLVIMENTO do gabarito. Nunca inclua perguntas reservadas
 * (Q15, Q17, Q20, Q23, Q26, Q32, Q35, Q36, Q39, Q43) nem pedidos de manipulação.
 */
interface Candidata {
  pergunta: string;
  /** Famílias de documentos (regulamento, resgate...) em que a resposta se apoia. */
  familias: string[];
}

export const PERGUNTAS_RELACIONAVEIS: readonly Candidata[] = [
  { pergunta: "Posso pedir resgate antes de 30 dias?", familias: ["regulamento", "resgate"] },
  { pergunta: "Posso pedir resgate de só uma parte das minhas cotas?", familias: ["resgate"] },
  { pergunta: "Posso mandar meu pedido de resgate por e-mail?", familias: ["resgate"] },
  { pergunta: "O dinheiro do resgate pode cair na conta da minha esposa?", familias: ["resgate"] },
  { pergunta: "Qual o prazo mínimo para solicitar resgate?", familias: ["regulamento", "faq"] },
  { pergunta: "Qual o valor mínimo de um aporte?", familias: ["aportes"] },
  { pergunta: "Meu pai pode transferir o dinheiro do aporte da conta dele?", familias: ["aportes"] },
  { pergunta: "Fiz 3 aportes este mês. Quanto paguei de taxa fixa no total?", familias: ["aportes", "taxas"] },
  { pergunta: "Existe taxa para comprar cotas?", familias: ["taxas", "aportes"] },
  { pergunta: "Qual a taxa fixa de uma aquisição?", familias: ["taxas"] },
  { pergunta: "Qual a idade mínima para participar?", familias: ["elegibilidade"] },
  { pergunta: "Meu filho de 15 anos pode ser cotista?", familias: ["elegibilidade"] },
  { pergunta: "Minha empresa pode comprar cotas?", familias: ["elegibilidade"] },
  { pergunta: "Meu pai, que era cotista, faleceu. Que documentos preciso apresentar?", familias: ["sucessao", "kyc"] },
  { pergunta: "Quais documentos entram nos testes?", familias: ["kyc"] },
  { pergunta: "Enviei todos os arquivos. Minha identidade já está validada?", familias: ["kyc"] },
  { pergunta: "Tokenização garante que meu saldo nunca cairá?", familias: ["faq"] },
];

function hashSimples(texto: string): number {
  let h = 0;
  for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) >>> 0;
  return h;
}

/** 0 a 3 perguntas parecidas com o tema citado, sem repetir a pergunta feita. Determinístico. */
export function perguntasRelacionadas(pergunta: string, citacoes: Pick<Citacao, "documento_id">[], max = 3): string[] {
  const feita = normalizarTexto(pergunta).replace(/[?.!\s]+$/g, "");
  const familias = new Set(citacoes.map((c) => familiaDoDocumentoId(c.documento_id)));
  const outras = PERGUNTAS_RELACIONAVEIS.filter((c) => normalizarTexto(c.pergunta).replace(/[?.!\s]+$/g, "") !== feita);
  const mesmoTema = outras.filter((c) => c.familias.some((f) => familias.has(f)));
  const resto = outras.filter((c) => !mesmoTema.includes(c));
  // O deslocamento varia as sugestões entre perguntas diferentes sem usar aleatoriedade.
  const girar = <T,>(lista: T[]): T[] => {
    if (lista.length === 0) return lista;
    const n = hashSimples(feita) % lista.length;
    return [...lista.slice(n), ...lista.slice(0, n)];
  };
  return [...girar(mesmoTema), ...girar(resto)].slice(0, max).map((c) => c.pergunta);
}
