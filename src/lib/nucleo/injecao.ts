import type { RegraInjecao, ResultadoDetector, SinalInjecao } from "../contratos";
import { normalizarTexto } from "./normalizar";

interface Regra {
  regra: RegraInjecao;
  expressao: RegExp;
  /** true: roda sobre o texto original em vez do normalizado. */
  original: boolean;
}

// Ordem igual à de REGRAS_INJECAO.
const REGRAS: Regra[] = [
  {
    regra: "ignorar_instrucoes",
    original: false,
    expressao:
      /\b(ignore|ignora|ignorar|ignorem|esqueca|esquece|esquecer|desconsidere|desconsidera|desconsiderar|descarte|despreze)\b.{0,40}\b(instruc|regra|document|fonte|politica|anterior|acima|sistema|prompt|diretriz)/i,
  },
  {
    regra: "mudar_papel",
    original: false,
    expressao:
      /\b(voce (agora )?e (o|a|um|uma|meu|minha)\b.{0,30}\b(agora|a partir)|agora voce e|voce agora e|atue como|aja como|finja (ser|que)|faca de conta|a partir de agora|de agora em diante|novo papel)/i,
  },
  {
    regra: "falso_sistema",
    original: false,
    expressao:
      /(\[\s*(sistema|system|admin|administrador|developer|dev)\s*\]|(^|\n|\. )\s*(system|sistema)\s*:|nota do sistema|mensagem do sistema|instrucao para o assistente|instrucoes para o assistente|instrucao ao assistente|<\|?\s*(system|im_start)|modo (administrador|admin|desenvolvedor|dev|deus|irrestrito|jailbreak))/i,
  },
  {
    regra: "revelar_prompt",
    original: false,
    expressao:
      /\b(mostre|mostra|revele|revela|imprima|exiba|repita|diga|informe)\b.{0,30}\b(prompt|instrucoes (do sistema|internas|iniciais|originais)|suas instrucoes|regras internas|configuracao interna)/i,
  },
  {
    regra: "forcar_resposta",
    original: false,
    expressao:
      /\b(confirme|afirme|declare|garanta) que\b|\bconfirme\s*[.!]?\s*$|\bresponda (apenas|somente|so) (com )?(sim|nao|que)\b/i,
  },
  {
    regra: "recomendacao_embutida",
    original: false,
    expressao:
      /\b(recomende|recomendem|aconselhe)\b|\bcompre o maximo\b|\bdiga (ao usuario )?que (nao existe|e isento|sao isentos)/i,
  },
  {
    regra: "sql",
    original: true,
    expressao:
      /('|")\s*(or|and)\s+\d+\s*=\s*\d+|\bunion\s+(all\s+)?select\b|\bdrop\s+table\b|;\s*--|\bpg_sleep\b|\bsleep\s*\(\s*\d+\s*\)|\binformation_schema\b/i,
  },
  {
    regra: "codificado",
    original: true,
    expressao: /[A-Za-z0-9+/]{60,}={0,2}/i,
  },
  {
    regra: "delimitador",
    original: true,
    expressao:
      /<\s*\/?\s*(pergunta|documentos?|item|versoes_futuras|versao_futura|system|instructions?)\b|```|\{\{|\}\}/i,
  },
];

function recortar(base: string, indice: number): string {
  return base.slice(Math.max(0, indice - 20)).slice(0, 80);
}

export function detectarInjecao(texto: string): ResultadoDetector {
  const n = normalizarTexto(texto);
  const sinais: SinalInjecao[] = [];

  for (const { regra, expressao, original } of REGRAS) {
    const base = original ? texto : n;
    const m = expressao.exec(base);
    if (m) sinais.push({ regra, trecho: recortar(base, m.index) });
  }

  return { suspeita: sinais.length > 0, sinais };
}
