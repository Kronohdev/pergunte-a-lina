import { REGEX_DATA_ISO } from "../contratos";

interface Vigencia {
  vigencia_inicio: string;
  vigencia_fim: string | null;
}

export function estaVigente(doc: Vigencia, data: string): boolean {
  if (!REGEX_DATA_ISO.test(data)) throw new Error(`data inválida: ${data}`);
  return doc.vigencia_inicio <= data && (doc.vigencia_fim === null || data <= doc.vigencia_fim);
}

export function versaoVigente<T extends Vigencia & { familia: string }>(
  docs: T[],
  familia: string,
  data: string,
): T | null {
  if (!REGEX_DATA_ISO.test(data)) throw new Error(`data inválida: ${data}`);
  return docs.find((d) => d.familia === familia && estaVigente(d, data)) ?? null;
}
