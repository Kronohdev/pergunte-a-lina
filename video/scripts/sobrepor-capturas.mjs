/* Sobrepõe etiquetas e realces animados (video/cenas/sobreposicoes/NN.html) às capturas da demo.
 *   node video/scripts/sobrepor-capturas.mjs [--so 03,05] [--eventos]   (--eventos: só grava os JSON)
 * Para cada cena: grava render/NN-sobreposicao-eventos.json, renderiza os quadros transparentes a 15 fps
 * (PNG, omitBackground) e compõe com ffmpeg sobre render/NN-...-base.mp4 (criado na 1ª vez a partir do original).
 * Saída: render/NN-....mp4, mesma duração e 30 fps, crf 18, yuv420p.
 */
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright-core")); }
catch { ({ chromium } = await import(pathToFileURL("C:/Users/kauap/hacklab-glina/node_modules/playwright-core/index.mjs").href)); }

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirSobre = path.join(raiz, "cenas", "sobreposicoes");
const dirRender = path.join(raiz, "render");
const FFMPEG = fs.existsSync("C:/Users/kauap/ffmpeg/bin/ffmpeg.exe") ? "C:/Users/kauap/ffmpeg/bin/ffmpeg.exe" : "ffmpeg";
const FFPROBE = FFMPEG.replace(/ffmpeg(\.exe)?$/, "ffprobe$1");
const FPS_SOBRE = 15;

const args = process.argv.slice(2);
const iSo = args.indexOf("--so");
const so = iSo >= 0 ? args[iSo + 1].split(",").map((s) => s.trim().padStart(2, "0")) : null;
const soEventos = args.includes("--eventos");

const CENAS = { "03": "03-demo-resposta", "05": "05-demo-opcoes", "06": "06-demo-fila", "07": "07-demo-manipulacao" };

const browser = await chromium.launch({ channel: "msedge", args: ["--force-color-profile=srgb", "--disable-lcd-text"] });
for (const [nn, nome] of Object.entries(CENAS)) {
  if (so && !so.includes(nn)) continue;
  const original = path.join(dirRender, nome + ".mp4");
  const base = path.join(dirRender, nome + "-base.mp4");
  if (!fs.existsSync(base)) fs.renameSync(original, base);
  const dur = Number(spawnSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", base]).stdout.toString().trim());

  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("  [erro na página]", nn, e.message));
  await page.goto(pathToFileURL(path.join(dirSobre, nn + ".html")).href + "?v=" + Date.now());
  await page.waitForFunction(() => window.__pronto === true, null, { timeout: 30000 });

  const eventos = await page.evaluate(() => window.EVENTOS);
  fs.writeFileSync(path.join(dirRender, `${nn}-sobreposicao-eventos.json`),
    JSON.stringify({ cena: nome, duracao: dur, nota: "t em segundos no MP4 da cena; tipo = efeito sonoro sugerido", eventos }, null, 2));
  console.log(nn, "eventos:", eventos.length);
  if (soEventos) { await ctx.close(); continue; }

  const dirQ = path.join(raiz, "frames", "sobre-" + nn);
  fs.rmSync(dirQ, { recursive: true, force: true });
  fs.mkdirSync(dirQ, { recursive: true });
  const n = Math.ceil(dur * FPS_SOBRE);
  for (let i = 0; i < n; i++) {
    await page.evaluate((t) => window.irPara(t), i / FPS_SOBRE);
    await page.screenshot({ path: path.join(dirQ, `s${String(i).padStart(5, "0")}.png`), omitBackground: true });
  }
  await ctx.close();
  console.log(nn, "quadros:", n);

  const r = spawnSync(FFMPEG, ["-v", "error", "-y", "-i", base,
    "-framerate", String(FPS_SOBRE), "-i", path.join(dirQ, "s%05d.png"),
    "-filter_complex", "[1:v]format=rgba,fps=30[s];[0:v][s]overlay=0:0:format=auto:eof_action=pass,format=yuv420p[v]",
    "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-r", "30", "-pix_fmt", "yuv420p",
    "-c:a", "copy", "-t", String(dur), original], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("ffmpeg falhou em " + nn);
  console.log(nn, "ok →", original);
}
await browser.close();
