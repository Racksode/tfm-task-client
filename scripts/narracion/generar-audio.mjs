import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const DIR = path.dirname(fileURLToPath(import.meta.url));
const AUDIO_DIR = path.join(DIR, "audio");
const VOICE = process.env.TTS_VOICE ?? "es-ES-AlvaroNeural";

async function durationMs(file) {
  const { stderr } = await run("ffmpeg", ["-i", file]).catch((e) => e);
  const match = stderr.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  if (!match) throw new Error(`No se pudo leer la duración de ${file}`);
  const [, h, m, s] = match;
  return Math.round((Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000);
}

async function main() {
  const guion = JSON.parse(await readFile(path.join(DIR, "guion.json"), "utf8"));
  await mkdir(AUDIO_DIR, { recursive: true });

  const duraciones = {};
  for (const seg of guion) {
    const mp3 = path.join(AUDIO_DIR, `${seg.id}.mp3`);
    console.log(`Generando "${seg.id}"…`);
    await run("edge-tts", ["--voice", VOICE, "--text", seg.narracion, "--write-media", mp3]);
    duraciones[seg.id] = await durationMs(mp3);
  }

  await writeFile(
    path.join(DIR, "duraciones.json"),
    JSON.stringify(duraciones, null, 2),
    "utf8",
  );
  console.log("Duraciones (ms):", duraciones);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
