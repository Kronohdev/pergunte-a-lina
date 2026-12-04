// Monta o vídeo pitch a partir das 10 cenas em video/render/ e, se existirem, dos áudios em video/audio/NN.*
// Sem áudio: cada cena dura o tempo do plano (prévia sem voz).
// Com áudio: a cena dura max(plano, voz + respiro); se a cena for mais curta, o último quadro é segurado.
// Uso: node video/scripts/montar-video.mjs [--saida video/render/pitch.mp4]
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const RAIZ = process.cwd();
const RENDER = path.join(RAIZ, "video", "render");
const AUDIO = path.join(RAIZ, "video", "audio");
const i = process.argv.indexOf("--saida");
const SAIDA = i >= 0 ? process.argv[i + 1] : path.join(RENDER, "pitch.mp4");
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const FFPROBE = process.env.FFPROBE ?? "ffprobe";

const CENAS = [
  ["01-abertura", 12], ["02-problema", 18], ["03-demo-resposta", 25], ["04-equipe", 15],
  ["05-demo-opcoes", 22], ["06-demo-fila", 25], ["07-demo-manipulacao", 13], ["08-numeros", 17],
  ["09-impacto", 13], ["10-encerramento", 10],
];
const ANTES = 0.35; // silêncio antes da voz em cada cena
const DEPOIS = 0.6; // respiro depois da voz

const duracao = (f) =>
  Number(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

const audios = existsSync(AUDIO) ? readdirSync(AUDIO) : [];
const args = ["-y", "-loglevel", "error"];
const filtros = [];
let total = 0;
const linhas = [];

CENAS.forEach(([nome, plano], k) => {
  const nn = nome.slice(0, 2);
  const video = path.join(RENDER, nome + ".mp4");
  if (!existsSync(video)) throw new Error("falta " + video);
  const arqAudio = audios.find((a) => a.startsWith(nn + ".") || a.startsWith(nn + "-") || a.startsWith(nn + "_"));
  const dv = duracao(video);
  const da = arqAudio ? duracao(path.join(AUDIO, arqAudio)) : 0;
  const d = Math.max(plano, arqAudio ? ANTES + da + DEPOIS : 0);
  args.push("-i", video);
  const extra = Math.max(0, d - dv + 0.05);
  filtros.push(
    `[${k * 2}:v]fps=30,scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,` +
      `tpad=stop_mode=clone:stop_duration=${extra.toFixed(3)},trim=duration=${d.toFixed(3)},setpts=PTS-STARTPTS[v${k}]`,
  );
  if (arqAudio) {
    args.push("-i", path.join(AUDIO, arqAudio));
    filtros.push(
      `[${k * 2 + 1}:a]aresample=48000,aformat=channel_layouts=stereo,` +
        `highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,` +
        `adelay=${Math.round(ANTES * 1000)}:all=1,apad,atrim=duration=${d.toFixed(3)},asetpts=PTS-STARTPTS[a${k}]`,
    );
  } else {
    args.push("-f", "lavfi", "-t", d.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo");
    filtros.push(`[${k * 2 + 1}:a]atrim=duration=${d.toFixed(3)},asetpts=PTS-STARTPTS[a${k}]`);
  }
  total += d;
  linhas.push(`${nome.padEnd(22)} ${d.toFixed(1).padStart(5)} s   ${arqAudio ? "voz " + da.toFixed(1) + " s" : "sem voz"}`);
});

const pares = CENAS.map((_, k) => `[v${k}][a${k}]`).join("");
filtros.push(`${pares}concat=n=${CENAS.length}:v=1:a=1[v][a0]`);
filtros.push(`[a0]loudnorm=I=-16:TP=-1.5:LRA=11[a]`);
const script = path.join(RENDER, "montagem.filtro.txt");
writeFileSync(script, filtros.join(";\n"));
args.push(
  "-filter_complex_script", script, "-map", "[v]", "-map", "[a]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30",
  "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", SAIDA,
);
console.log(linhas.join("\n"));
console.log(`total: ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, "0")} (${total.toFixed(1)} s)`);
if (total > 180) console.log("ATENÇÃO: passou de 3:00, o limite do edital.");
execFileSync(FFMPEG, args, { stdio: "inherit" });
console.log("ok -> " + SAIDA);
