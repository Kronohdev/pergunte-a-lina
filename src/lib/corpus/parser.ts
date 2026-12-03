import type { DocumentoParseado, ItemParseado } from "../contratos";

export class ErroCorpus extends Error {}

const REGEX_ITEM = /^##\s+(\d+(?:\.\d+)+)\s+(.+?)\s*$/;

function limparTexto(linhas: string[]): string {
  return linhas.join("\n").trim().replace(/\n{3,}/g, "\n\n");
}

export function parsearDocumento(markdown: string, arquivo: string): DocumentoParseado {
  const linhas = markdown.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");

  const idxTitulo = linhas.findIndex((l) => l.trim() !== "");
  if (idxTitulo === -1 || !linhas[idxTitulo].startsWith("# ")) {
    throw new ErroCorpus(`${arquivo}: falta o título (linha '# ...')`);
  }
  const titulo = linhas[idxTitulo].slice(2).trim();

  const cabecalho: string[] = [];
  const itens: ItemParseado[] = [];
  const numeros = new Set<string>();
  let atual: { numero: string; titulo: string; linhas: string[] } | null = null;

  const fechar = () => {
    if (!atual) return;
    const texto = limparTexto(atual.linhas);
    if (!texto) throw new ErroCorpus(`${arquivo}: item ${atual.numero} sem texto`);
    itens.push({ numero: atual.numero, titulo: atual.titulo, texto });
  };

  for (const linha of linhas.slice(idxTitulo + 1)) {
    if (linha.startsWith("##")) {
      const m = REGEX_ITEM.exec(linha);
      if (!m) throw new ErroCorpus(`${arquivo}: título de item sem número: '${linha}'`);
      fechar();
      if (numeros.has(m[1])) throw new ErroCorpus(`${arquivo}: item ${m[1]} repetido`);
      numeros.add(m[1]);
      atual = { numero: m[1], titulo: m[2], linhas: [] };
    } else if (atual) {
      atual.linhas.push(linha);
    } else {
      cabecalho.push(linha);
    }
  }
  fechar();

  if (itens.length === 0) throw new ErroCorpus(`${arquivo}: nenhum item numerado`);
  return { titulo, cabecalho: cabecalho.join("\n").trim(), itens };
}
