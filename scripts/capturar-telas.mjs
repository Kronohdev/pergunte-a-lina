// Captura de telas (desktop 1440 e celular 390) com Playwright + Edge instalado (playwright-core, Apache-2.0).
// Espera a abertura animada, rola a página inteira para disparar as entradas por visibilidade
// e só então fotografa a página inteira.
// Uso: node scripts/capturar-telas.mjs [--base http://localhost:3100] [--so inicio,avaliacao] [--clique]
//   --clique: em /perguntar, clica na primeira sugestão e fotografa a resposta (chama a API de verdade).
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const arg = (nome) => {
  const i = process.argv.indexOf(nome);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const base = (arg("--base") ?? "http://localhost:3100").replace(/\/$/, "");
const so = arg("--so")?.split(",");
const comClique = process.argv.includes("--clique");
const saida = path.join(process.cwd(), "docs", "design", "capturas");

const rotas = [
  ["inicio", "/"],
  ["perguntar", "/perguntar"],
  ["perguntar-data", "/perguntar?data=2026-09-15"],
  ["fonte", "/fonte/regulamento-v2?item=7.2&trecho=" + encodeURIComponent("a partir de 30 dias corridos após a aquisição") + "#item-7-2"],
  ["fonte-futura", "/fonte/regulamento-v3?item=7.3&data=2026-11-29"],
  ["regras", "/regras"],
  ["avaliacao", "/avaliacao"],
  ["assessor-porta", "/assessor"],
  ["assessor", "/assessor?demo=1"],
  ["seguranca", "/assessor/seguranca?demo=1"],
  ["404", "/esta-pagina-nao-existe"],
].filter(([nome]) => !so || so.includes(nome));

const telas = [
  ["desktop", { width: 1440, height: 900 }],
  ["celular", { width: 390, height: 844, isMobile: true, deviceScaleFactor: 1 }],
];

async function rolarTudo(pagina) {
  await pagina.evaluate(async () => {
    const passo = Math.max(200, window.innerHeight * 0.6);
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 180));
    }
    window.scrollTo(0, 0);
  });
}

mkdirSync(saida, { recursive: true });
const navegador = await chromium.launch({ channel: "msedge", headless: true });
let falhas = 0;
for (const [nome, rota] of rotas) {
  for (const [tela, viewport] of telas) {
    const arquivo = path.join(saida, `${nome}-${tela}.png`);
    const { isMobile, deviceScaleFactor, ...tamanho } = viewport;
    const ctx = await navegador.newContext({ viewport: tamanho, isMobile, deviceScaleFactor, locale: "pt-BR" });
    const pagina = await ctx.newPage();
    const erros = [];
    pagina.on("pageerror", (e) => erros.push(e.message));
    try {
      await pagina.goto(base + rota, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(4500); // abertura animada da landing
      await rolarTudo(pagina);
      await pagina.waitForTimeout(1800); // contadores e entradas terminam
      await pagina.screenshot({ path: arquivo, fullPage: true });
      if (comClique && nome === "perguntar") {
        const sugestao = pagina.locator("main button").filter({ hasText: "?" }).first();
        await sugestao.click();
        await pagina.waitForTimeout(30000);
        await pagina.screenshot({ path: path.join(saida, `perguntar-resposta-${tela}.png`), fullPage: true });
      }
      console.log(`ok      ${nome}-${tela}.png${erros.length ? "  (erros JS: " + erros.join(" | ") + ")" : ""}`);
    } catch (e) {
      falhas++;
      console.log(`FALHOU  ${nome}-${tela}.png: ${e.message.split("\n")[0]}`);
    }
    await ctx.close();
  }
}
await navegador.close();
console.log(`\nTotal: ${rotas.length * telas.length - falhas} capturas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
