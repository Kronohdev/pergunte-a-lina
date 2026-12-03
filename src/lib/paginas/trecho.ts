import { LIMITES, type FaixaTexto } from "../contratos";
import { normalizarComMapa, normalizarTexto } from "../nucleo/normalizar";
import { dividirTrecho } from "../nucleo/verificacao";

/**
 * Localiza `trecho` dentro de `textoItem` com a mesma regra de verificarUma (núcleo):
 * fragmentos separados por reticências, comparação normalizada e em sequência.
 * Devolve faixas [inicio, fim) em índices do texto original, ou null se não confere.
 */
export function localizarTrecho(textoItem: string, trecho: string): FaixaTexto[] | null {
  if (trecho.trim() === "") return null;
  const fragmentos = dividirTrecho(trecho).map(normalizarTexto);
  if (fragmentos.length === 0) return null;
  const soma = fragmentos.reduce((acc, f) => acc + f.length, 0);
  if (
    soma < LIMITES.TRECHO_MIN_CARACTERES ||
    soma > LIMITES.TRECHO_MAX_CARACTERES ||
    fragmentos.some((f) => f.length < LIMITES.FRAGMENTO_MIN_CARACTERES)
  ) {
    return null;
  }

  const alvo = normalizarComMapa(textoItem);
  const faixas: FaixaTexto[] = [];
  let cursor = 0;
  for (const frag of fragmentos) {
    const ini = alvo.texto.indexOf(frag, cursor);
    if (ini < 0) return null;
    const fim = ini + frag.length;
    cursor = fim;
    const ultimo = alvo.mapa[fim - 1];
    const codigo = textoItem.charCodeAt(ultimo);
    const origFim = ultimo + (codigo >= 0xd800 && codigo <= 0xdbff ? 2 : 1);
    faixas.push({ inicio: alvo.mapa[ini], fim: origFim });
  }
  return faixas;
}
