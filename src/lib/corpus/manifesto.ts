import {
  REGEX_DATA_ISO,
  TIPOS_DOCUMENTO,
  type DocumentoManifesto,
  type ManifestoCorpus,
} from "../contratos";
import { ErroCorpus } from "./parser";

const naoVazia = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const ehData = (v: unknown): v is string => typeof v === "string" && REGEX_DATA_ISO.test(v);

export function validarManifesto(dados: unknown): ManifestoCorpus {
  const problemas: string[] = [];

  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) {
    throw new ErroCorpus("manifesto: deve ser um objeto");
  }
  const m = dados as Record<string, unknown>;
  if (!naoVazia(m.versao_base)) problemas.push("manifesto: versao_base ausente ou vazia");
  if (!ehData(m.atualizado_em)) problemas.push("manifesto: atualizado_em inválido");
  if (!Array.isArray(m.documentos) || m.documentos.length === 0) {
    problemas.push("manifesto: documentos deve ser uma lista não vazia");
    throw new ErroCorpus(problemas.join("\n"));
  }

  const docs: Record<string, unknown>[] = [];
  const ids = new Set<string>();
  m.documentos.forEach((bruto: unknown, i: number) => {
    if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
      problemas.push(`documentos[${i}]: deve ser um objeto`);
      return;
    }
    const d = bruto as Record<string, unknown>;
    docs.push(d);
    const nome = naoVazia(d.id) ? d.id : `documentos[${i}]`;
    for (const campo of ["id", "arquivo", "familia", "titulo", "versao"] as const) {
      if (!naoVazia(d[campo])) problemas.push(`${nome}: campo ${campo} ausente ou vazio`);
    }
    if (typeof d.tipo !== "string" || !(TIPOS_DOCUMENTO as readonly string[]).includes(d.tipo)) {
      problemas.push(`${nome}: tipo inválido`);
    }
    if (!ehData(d.vigencia_inicio)) problemas.push(`${nome}: vigencia_inicio inválida`);
    if (d.vigencia_fim !== null && !ehData(d.vigencia_fim)) {
      problemas.push(`${nome}: vigencia_fim deve ser data ou null`);
    }
    if (ehData(d.vigencia_inicio) && ehData(d.vigencia_fim) && d.vigencia_fim < d.vigencia_inicio) {
      problemas.push(`${nome}: vigencia_fim anterior ao início`);
    }
    if (d.substitui !== null && !naoVazia(d.substitui)) {
      problemas.push(`${nome}: substitui deve ser id ou null`);
    }
    if (d.resumo_mudancas !== null && typeof d.resumo_mudancas !== "string") {
      problemas.push(`${nome}: resumo_mudancas deve ser texto ou null`);
    }
    if (naoVazia(d.id)) {
      if (ids.has(d.id)) problemas.push(`${nome}: id repetido`);
      ids.add(d.id);
      if (d.arquivo !== `${d.id}.md`) problemas.push(`${nome}: arquivo deve ser ${d.id}.md`);
    }
  });

  const porId = new Map(docs.filter((d) => naoVazia(d.id)).map((d) => [d.id as string, d]));
  for (const d of docs) {
    if (naoVazia(d.substitui)) {
      const alvo = porId.get(d.substitui);
      if (!alvo) problemas.push(`${String(d.id)}: substitui '${d.substitui}' não existe`);
      else if (alvo.familia !== d.familia) {
        problemas.push(`${String(d.id)}: substitui '${d.substitui}' de outra família`);
      }
    }
  }

  const familias = new Map<string, Record<string, unknown>[]>();
  for (const d of docs) {
    if (!naoVazia(d.familia) || !ehData(d.vigencia_inicio)) continue;
    familias.set(d.familia, [...(familias.get(d.familia) ?? []), d]);
  }
  for (const [familia, versoes] of familias) {
    const ordenadas = [...versoes].sort((a, b) =>
      (a.vigencia_inicio as string).localeCompare(b.vigencia_inicio as string),
    );
    for (let i = 0; i < ordenadas.length - 1; i++) {
      const fim = ordenadas[i].vigencia_fim;
      const proximo = ordenadas[i + 1].vigencia_inicio as string;
      if (!ehData(fim) || fim >= proximo) {
        problemas.push(
          `família ${familia}: vigências de ${String(ordenadas[i].id)} e ${String(ordenadas[i + 1].id)} se sobrepõem`,
        );
      }
    }
  }

  if (problemas.length > 0) throw new ErroCorpus(problemas.join("\n"));
  return {
    versao_base: m.versao_base as string,
    atualizado_em: m.atualizado_em as string,
    documentos: docs as unknown as DocumentoManifesto[],
  };
}
