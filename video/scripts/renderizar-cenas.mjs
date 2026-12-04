/* Renderiza as cenas animadas (video/cenas/NN-nome.html) em MP4, quadro a quadro e de forma determinística.
 *
 *   node video/scripts/renderizar-cenas.mjs                 todas as cenas
 *   node video/scripts/renderizar-cenas.mjs --so 01,08      só algumas
 *   node video/scripts/renderizar-cenas.mjs --previa        meia resolução, mais rápido (video/render/previa/)
 *   node video/scripts/renderizar-cenas.mjs --so 01 --poster-so   só pôsteres e thumbnail (sem vídeo)
 *
 * Cada HTML expõe window.irPara(t), window.DURACAO (segundos do plano) e window.POSTER (instante do pôster).
 * Duração do MP4 = DURACAO + 1,5 s segurando o último quadro.
 */
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright-core"));
} catch {
  ({ chromium } = await import(pathToFileURL("C:/Users/kauap/hacklab-glina/node_modules/playwright-core/index.mjs").href));
}

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirCenas = path.join(raiz, "cenas");
const FPS = 30;
const FOLGA = 1.5;
const FFMPEG = fs.existsSync("C:/Users/kauap/ffmpeg/bin/ffmpeg.exe") ? "C:/Users/kauap/ffmpeg/bin/ffmpeg.exe" : "ffmpeg";

const args = process.argv.slice(2);
const previa = args.includes("--previa");
const posterSo = args.includes("--poster-so");
const iSo = args.indexOf("--so");
const so = iSo >= 0 ? args[iSo + 1].split(",").map((s) => s.trim().padStart(2, "0")) : null;
const iPar = args.indexOf("--paralelo");
const PARALELO = iPar >= 0 ? Number(args[iPar + 1]) : 4;

const saida = path.join(raiz, "render", previa ? "previa" : "");
const dirPosteres = path.join(raiz, "render", "posteres");
fs.mkdirSync(saida, { recursive: true });
fs.mkdirSync(dirPosteres, { recursive: true });

const cenas = fs
  .readdirSync(dirCenas)
  .filter((f) => /^\d\d-.+\.html$/.test(f))
  .filter((f) => !so || so.includes(f.slice(0, 2)))
  .sort();

const escala = previa ? 0.5 : 1;
const browser = await chromium.launch({ channel: "msedge", args: ["--force-color-profile=srgb", "--disable-lcd-text"] });

async function abrir(arquivo, largura = 1920, altura = 1080) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: escala });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("  [erro na página]", arquivo, e.message));
  await page.goto(pathToFileURL(path.join(dirCenas, arquivo)).href + "?v=" + Date.now());
  await page.waitForFunction(() => window.__pronto === true, null, { timeout: 30000 });
  return { ctx, page };
}

for (const arquivo of cenas) {
  const nn = arquivo.slice(0, 2);
  const nome = arquivo.replace(/\.html$/, "");
  const t0 = Date.now();
  const probe = await abrir(arquivo);
  const duracao = await probe.page.evaluate(() => window.DURACAO);
  const tPoster = await probe.page.evaluate(() => window.POSTER);
  await probe.page.evaluate((t) => window.irPara(t), tPoster ?? duracao);
  await probe.page.screenshot({ path: path.join(dirPosteres, `${nome}.png`), type: "png" });
  await probe.ctx.close();
  if (posterSo) { console.log(`${nome}: pôster ok`); continue; }

  const total = Math.round((duracao + FOLGA) * FPS);
  const dirFrames = path.join(raiz, "frames", nn + (previa ? "-previa" : ""));
  fs.rmSync(dirFrames, { recursive: true, force: true });
  fs.mkdirSync(dirFrames, { recursive: true });

  const trabalhadores = await Promise.all(Array.from({ length: PARALELO }, () => abrir(arquivo)));
  let proximo = 0;
  await Promise.all(
    trabalhadores.map(async ({ page }) => {
      for (;;) {
        const i = proximo++;
        if (i >= total) return;
        await page.evaluate((t) => window.irPara(t), Math.min(i / FPS, duracao + FOLGA));
        await page.screenshot({ path: path.join(dirFrames, String(i).padStart(5, "0") + ".jpg"), type: "jpeg", quality: previa ? 80 : 95 });
      }
    }),
  );
  await Promise.all(trabalhadores.map(({ ctx }) => ctx.close()));

  const mp4 = path.join(saida, `${nome}.mp4`);
  const r = spawnSync(
    FFMPEG,
    ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dirFrames, "%05d.jpg"),
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", previa ? "26" : "18", "-preset", previa ? "veryfast" : "slow",
      "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", "-r", String(FPS), mp4],
    { stdio: "inherit" },
  );
  if (r.status !== 0) throw new Error("ffmpeg falhou em " + nome);
  console.log(`${nome}: ${total} quadros (${(duracao + FOLGA).toFixed(1)} s) em ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${path.relative(process.cwd(), mp4)}`);
}

// Thumbnail do YouTube (1280x720) a partir de video/cenas/thumbnail.html (quando renderizando tudo ou com --thumb)
if ((!so || args.includes("--thumb")) && fs.existsSync(path.join(dirCenas, "thumbnail.html"))) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(dirCenas, "thumbnail.html")).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.__pronto === true, null, { timeout: 30000 });
  await page.screenshot({ path: path.join(raiz, "render", "thumbnail.png"), type: "png" });
  await ctx.close();
  console.log("thumbnail.png ok");
}
await browser.close();
