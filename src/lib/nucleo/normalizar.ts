export interface TextoNormalizado {
  texto: string;
  /** Para cada caractere de `texto`, o índice (UTF-16) de origem em `original`. */
  mapa: number[];
}

const ASPAS_DUPLAS = new Set(["“", "”", "„", "‟", "«", "»", "″"]);
const ASPAS_SIMPLES = new Set(["‘", "’", "‚", "‛", "′", "´", "`"]);
const TRAVESSOES = new Set(["–", "—", "‒", "―", "−", "‑"]);

function substituirPontuacao(c: string): string | null {
  if (ASPAS_DUPLAS.has(c)) return '"';
  if (ASPAS_SIMPLES.has(c)) return "'";
  if (TRAVESSOES.has(c)) return "-";
  return null;
}

export function normalizarComMapa(original: string): TextoNormalizado {
  const saida: string[] = [];
  const mapa: number[] = [];

  for (let i = 0; i < original.length; i++) {
    const c = original[i];
    const trocado = substituirPontuacao(c);
    if (trocado !== null) {
      saida.push(trocado);
      mapa.push(i);
      continue;
    }
    if (/\s/.test(c)) {
      if (saida.length > 0 && saida[saida.length - 1] !== " ") {
        saida.push(" ");
        mapa.push(i);
      }
      continue;
    }
    const norm = c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    for (const ch of norm) {
      // `for...of` itera por code points; empilhe cada unidade UTF-16 para manter texto e mapa alinhados.
      for (let k = 0; k < ch.length; k++) {
        saida.push(ch[k]);
        mapa.push(i);
      }
    }
  }

  if (saida.length > 0 && saida[saida.length - 1] === " ") {
    saida.pop();
    mapa.pop();
  }

  return { texto: saida.join(""), mapa };
}

export function normalizarTexto(original: string): string {
  return normalizarComMapa(original).texto;
}
