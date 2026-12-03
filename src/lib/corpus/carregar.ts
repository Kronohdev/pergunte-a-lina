import { readFile } from "node:fs/promises";
import path from "node:path";
import type { DocumentoCarregado, ManifestoCorpus } from "../contratos";
import { validarManifesto } from "./manifesto";
import { ErroCorpus, parsearDocumento } from "./parser";

export interface OpcoesCarga {
  diretorio?: string;
  sobreposicoes?: string;
}

export interface CorpusCarregado {
  manifesto: ManifestoCorpus;
  documentos: DocumentoCarregado[];
}

/** Lê um arquivo; devolve null se não existe. */
async function lerSeExiste(caminho: string): Promise<string | null> {
  try {
    return await readFile(caminho, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

export async function carregarCorpusLocal(opcoes: OpcoesCarga = {}): Promise<CorpusCarregado> {
  const diretorio = opcoes.diretorio ?? path.join(process.cwd(), "corpus");

  const bruto = await lerSeExiste(path.join(diretorio, "manifesto.json"));
  if (bruto === null) throw new ErroCorpus(`manifesto.json: arquivo não encontrado em ${diretorio}`);
  let json: unknown;
  try {
    json = JSON.parse(bruto.replace(/^﻿/, ""));
  } catch {
    throw new ErroCorpus("manifesto.json: JSON inválido");
  }
  const manifesto = validarManifesto(json);

  const documentos: DocumentoCarregado[] = [];
  for (const doc of manifesto.documentos) {
    let markdown: string | null = null;
    if (opcoes.sobreposicoes) {
      markdown = await lerSeExiste(path.join(opcoes.sobreposicoes, doc.arquivo));
    }
    markdown ??= await lerSeExiste(path.join(diretorio, doc.arquivo));
    if (markdown === null) {
      throw new ErroCorpus(`${doc.arquivo}: arquivo não encontrado em ${diretorio}`);
    }
    const parseado = parsearDocumento(markdown, doc.arquivo);
    if (parseado.titulo !== doc.titulo) {
      throw new ErroCorpus(`${doc.arquivo}: título difere do manifesto`);
    }
    if (!parseado.titulo.endsWith("— FICTÍCIO")) {
      throw new ErroCorpus(`${doc.arquivo}: título deve terminar com '— FICTÍCIO'`);
    }
    documentos.push({ ...doc, cabecalho: parseado.cabecalho, itens: parseado.itens });
  }
  return { manifesto, documentos };
}
