// Monta o vídeo pitch a partir das 10 cenas em video/render/ e das camadas de som, quando existirem:
//   video/audio/NN.wav          narração por cena (obrigatória para o vídeo final; sem ela, prévia sem voz)
//   video/audio/lina/NN.wav     fala curta da Lina (voz sintetizada), entra depois da narração da cena
//   video/audio/efeitos/NN.wav  efeitos sonoros no tempo do MP4 da cena (antes da aceleração)
//   video/audio/trilha.wav      trilha de fundo, abaixa sozinha quando há voz
//   video/legendas/en.json      legenda em inglês (gera .srt para o YouTube e .ass queimado no vídeo)
// Uso: node video/scripts/montar-video.mjs [--saida video/render/pitch.mp4] [--sem-legenda]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const RAIZ = process.cwd();
const RENDER = path.join(RAIZ, "video", "render");
const AUDIO = path.join(RAIZ, "video", "audio");
const i = process.argv.indexOf("--saida");
const SAIDA = i >= 0 ? process.argv[i + 1] : path.join(RENDER, "pitch.mp4");
const COM_LEGENDA = !process.argv.includes("--sem-legenda");
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const FFPROBE = process.env.FFPROBE ?? "ffprobe";

const CENAS = [
  ["01-abertura", 12], ["02-problema", 18], ["03-demo-resposta", 25], ["04-equipe", 15],
  ["05-demo-opcoes", 22], ["06-demo-fila", 25], ["07-demo-manipulacao", 13], ["08-numeros", 17],
  ["09-impacto", 13], ["10-encerramento", 10],
];
const ANTES = 0.35; // silêncio antes da voz em cada cena
const DEPOIS = 0.6; // respiro depois da voz
const LINA_ATRASO = 0.3; // pausa entre a narração e a fala da Lina

const duracao = (f) =>
  Number(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
const achar = (dir, nn) =>
  existsSync(dir) ? readdirSync(dir).find((a) => /\.(wav|m4a|mp3|ogg)$/i.test(a) && a.startsWith(nn)) : undefined;

const legendas = existsSync(path.join(RAIZ, "video", "legendas", "en.json"))
  ? JSON.parse(readFileSync(path.join(RAIZ, "video", "legendas", "en.json"), "utf8")).cenas
  : {};
const trilha = existsSync(path.join(AUDIO, "trilha.wav")) ? path.join(AUDIO, "trilha.wav") : null;

const args = ["-y", "-loglevel", "error"];
const filtros = [];
const linhas = [];
const subs = []; // { a, b, texto, lina }
let entrada = 0;
let total = 0;
const linha_do_tempo = [];

CENAS.forEach(([nome, plano], k) => {
  const nn = nome.slice(0, 2);
  const video = path.join(RENDER, nome + ".mp4");
  if (!existsSync(video)) throw new Error("falta " + video);
  const voz = achar(AUDIO, nn);
  const lina = achar(path.join(AUDIO, "lina"), nn);
  const efeitos = achar(path.join(AUDIO, "efeitos"), nn);
  const dv = duracao(video);
  const da = voz ? duracao(path.join(AUDIO, voz)) : 0;
  const dl = lina ? duracao(path.join(AUDIO, "lina", lina)) : 0;

  // Com voz, acelera a cena (até 1,25x nas animações e 1,12x nas capturas) para não sobrar silêncio.
  const limite = nome.includes("demo") ? 1.12 : 1.25;
  const fimVoz = voz ? ANTES + da + DEPOIS : 0;
  const f = voz ? Math.min(limite, Math.max(1, plano / fimVoz)) : 1;
  const inicioLina = voz ? ANTES + da + LINA_ATRASO : 0.5;
  let d = Math.max(plano / f, fimVoz);
  if (lina) d = Math.max(d, inicioLina + dl + 0.5);

  // vídeo
  const iv = entrada++;
  args.push("-i", video);
  const extra = Math.max(0, d - dv / f + 0.05);
  filtros.push(
    `[${iv}:v]setpts=PTS/${f.toFixed(4)},fps=30,scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,` +
      `tpad=stop_mode=clone:stop_duration=${extra.toFixed(3)},trim=duration=${d.toFixed(3)},setpts=PTS-STARTPTS[v${k}]`,
  );

  // voz (narração + Lina)
  const partes = [];
  if (voz) {
    const ia = entrada++;
    args.push("-i", path.join(AUDIO, voz));
    filtros.push(
      `[${ia}:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,` +
        `acompressor=threshold=-20dB:ratio=3:attack=5:release=120,adelay=${Math.round(ANTES * 1000)}:all=1[n${k}]`,
    );
    partes.push(`[n${k}]`);
  }
  if (lina) {
    const il = entrada++;
    args.push("-i", path.join(AUDIO, "lina", lina));
    filtros.push(
      `[${il}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.9,adelay=${Math.round(inicioLina * 1000)}:all=1[l${k}]`,
    );
    partes.push(`[l${k}]`);
  }
  if (partes.length === 0) {
    const is = entrada++;
    args.push("-f", "lavfi", "-t", d.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo");
    partes.push(`[${is}:a]`);
  }
  filtros.push(
    `${partes.join("")}${partes.length > 1 ? `amix=inputs=${partes.length}:normalize=0,` : "anull,"}` +
      `apad,atrim=duration=${d.toFixed(3)},asetpts=PTS-STARTPTS[a${k}]`,
  );

  // efeitos (no tempo do MP4 da cena; acompanham a aceleração)
  if (efeitos) {
    const ie = entrada++;
    args.push("-i", path.join(AUDIO, "efeitos", efeitos));
    filtros.push(
      `[${ie}:a]aresample=48000,aformat=channel_layouts=stereo,atempo=${f.toFixed(4)},` +
        `apad,atrim=duration=${d.toFixed(3)},asetpts=PTS-STARTPTS[s${k}]`,
    );
  } else {
    const ie = entrada++;
    args.push("-f", "lavfi", "-t", d.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo");
    filtros.push(`[${ie}:a]atrim=duration=${d.toFixed(3)},asetpts=PTS-STARTPTS[s${k}]`);
  }

  // legendas
  const leg = legendas[nn];
  if (leg && voz) {
    for (const [t0, t1, texto] of leg.falas) {
      subs.push({ a: total + ANTES + Math.max(0, t0 - leg.corte), b: total + ANTES + (t1 - leg.corte) + 0.15, texto });
    }
    if (leg.lina && lina) subs.push({ a: total + inicioLina, b: total + inicioLina + dl + 0.3, texto: leg.lina, lina: true });
  }

  linha_do_tempo.push({ cena: nome, inicio: +total.toFixed(3), duracao: +d.toFixed(3), aceleracao: +f.toFixed(4) });
  total += d;
  linhas.push(
    `${nome.padEnd(22)} ${d.toFixed(1).padStart(5)} s   ${voz ? "voz " + da.toFixed(1) + " s" : "sem voz"}` +
      `${lina ? " + Lina" : ""}${efeitos ? " + efeitos" : ""}   ${f > 1 ? f.toFixed(2) + "x" : ""}`,
  );
});

const pares = CENAS.map((_, k) => `[v${k}][a${k}][s${k}]`).join("");
filtros.push(`${pares}concat=n=${CENAS.length}:v=1:a=2[vc][voz][sfx]`);

// legenda em inglês: .srt (YouTube) e .ass (queimada)
const fmt = (t, sep) => {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, r = ms % 1000;
  return sep === ","
    ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(r).padStart(3, "0")}`
    : `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(Math.floor(r / 10)).padStart(2, "0")}`;
};
subs.sort((x, y) => x.a - y.a);
for (let j = 0; j < subs.length - 1; j++) subs[j].b = Math.min(subs[j].b, subs[j + 1].a - 0.02);
const dirLeg = path.join(RAIZ, "video", "legendas");
writeFileSync(
  path.join(dirLeg, "pitch.en.srt"),
  subs.map((s, j) => `${j + 1}\n${fmt(s.a, ",")} --> ${fmt(s.b, ",")}\n${s.texto}\n`).join("\n"),
);
const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Narr,Segoe UI Semibold,40,&H00FFFFFF,&H00FFFFFF,&H28403A16,&H28403A16,0,0,0,0,100,100,0,0,3,12,0,2,220,220,22,1
Style: Lina,Segoe UI Semibold,40,&H0066D9FF,&H0066D9FF,&H28304FC2,&H28304FC2,0,1,0,0,100,100,0,0,3,12,0,2,220,220,22,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${subs.map((s) => `Dialogue: 0,${fmt(s.a)},${fmt(s.b)},${s.lina ? "Lina" : "Narr"},,0,0,0,,{\\fad(120,120)}${s.texto.replace(/\n/g, "\\N")}`).join("\n")}
`;
writeFileSync(path.join(dirLeg, "pitch.en.ass"), ass);
writeFileSync(path.join(RENDER, "linha-do-tempo-final.json"), JSON.stringify(linha_do_tempo, null, 2));

filtros.push(COM_LEGENDA && subs.length ? `[vc]subtitles=video/legendas/pitch.en.ass[v]` : `[vc]null[v]`);

// mixagem: voz + efeitos + trilha (abaixa quando há voz)
if (trilha) {
  const it = entrada++;
  args.push("-i", trilha);
  filtros.push(`[voz]asplit=2[voz1][vozsc]`);
  filtros.push(
    `[${it}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=duration=${total.toFixed(3)},` +
      `afade=t=out:st=${(total - 3).toFixed(3)}:d=3,volume=0.55[tr]`,
  );
  filtros.push(`[tr][vozsc]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=500[trd]`);
  filtros.push(`[voz1][sfx][trd]amix=inputs=3:normalize=0:weights=1 0.8 1[mix]`);
} else {
  filtros.push(`[voz][sfx]amix=inputs=2:normalize=0:weights=1 0.8[mix]`);
}
filtros.push(`[mix]loudnorm=I=-16:TP=-1.5:LRA=11[a]`);

const script = path.join(RENDER, "montagem.filtro.txt");
writeFileSync(script, filtros.join(";\n"));
args.push(
  "-filter_complex_script", script, "-map", "[v]", "-map", "[a]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30",
  "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", SAIDA,
);
console.log(linhas.join("\n"));
console.log(`trilha: ${trilha ? "sim" : "não"} · legendas: ${subs.length}`);
console.log(`total: ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, "0")} (${total.toFixed(1)} s)`);
if (total > 180) console.log("ATENÇÃO: passou de 3:00, o limite do edital.");
execFileSync(FFMPEG, args, { stdio: "inherit", cwd: RAIZ });
console.log("ok -> " + SAIDA);
