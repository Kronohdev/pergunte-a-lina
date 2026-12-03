// Verifica as licenças de todos os pacotes do package-lock.json (regra do edital: só permissivas).
import { readFileSync } from "node:fs";

// Exceções declaradas (prefixos de nome). Nenhuma no momento.
const EXCECOES = [];

const PROIBIDAS = /\b(A?GPL|LGPL|MPL|EPL|EUPL|CDDL|OSL|SSPL|CC-BY-SA)\b/i;

const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"));

const contagem = new Map();
const excecoes = [];
const desconhecidas = [];
const proibidas = [];
let total = 0;

for (const [caminho, info] of Object.entries(lock.packages ?? {})) {
  if (caminho === "") continue;
  total++;
  const nome = caminho.slice(caminho.lastIndexOf("node_modules/") + "node_modules/".length);
  let licenca = info.license;
  if (licenca && typeof licenca === "object") licenca = licenca.type;
  if (!licenca) licenca = "DESCONHECIDA";
  licenca = String(licenca);

  contagem.set(licenca, (contagem.get(licenca) ?? 0) + 1);
  if (licenca === "DESCONHECIDA") desconhecidas.push(nome);

  if (PROIBIDAS.test(licenca) || licenca.includes("GPL")) {
    if (EXCECOES.some((p) => nome.startsWith(p))) excecoes.push(`${nome} (${licenca})`);
    else proibidas.push(`${nome} (${licenca})`);
  }
}

console.log(`Total de pacotes: ${total}`);
console.log("Por licença:");
for (const [l, n] of [...contagem].sort((a, b) => b[1] - a[1])) console.log(`  ${n}\t${l}`);

console.log(`\nExceções declaradas encontradas (${excecoes.length}):`);
for (const e of excecoes) console.log(`  ${e}`);

console.log(`\nAVISO, licença DESCONHECIDA (${desconhecidas.length}):`);
for (const d of desconhecidas) console.log(`  ${d}`);

console.log(`\nProibidas (${proibidas.length}):`);
for (const p of proibidas) console.log(`  ${p}`);

process.exit(proibidas.length > 0 ? 1 : 0);
