import { readFile, mkdtemp, rm, writeFile, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(DIR, "..", "..");
const VIDEO_DIR = path.join(ROOT, "docs", "video");
const AUDIO_DIR = path.join(DIR, "audio");

const PARTS = [
  { part: "admin", file: "demo-tfm-1-admin" },
  { part: "cliente", file: "demo-tfm-2-cliente" },
];

/** Construye el audio compuesto de una parte: cada frase entra exactamente
 * en el instante real (`atMs`) en que su subtítulo apareció en el vídeo
 * (registrado por video-demo-tfm.mjs), no en un tiempo estimado a ciegas. */
async function buildPartVideo(part, file, workDir) {
  const timeline = JSON.parse(
    await readFile(path.join(DIR, `timeline-${part}.json`), "utf8"),
  );
  const webm = path.join(VIDEO_DIR, `${file}.webm`);
  const outMp4 = path.join(workDir, `${file}.mp4`);

  await access(webm).catch(() => {
    throw new Error(
      `Falta ${webm} — no se versiona en git (ver docs/notas/31). ` +
        "Ejecuta antes `node scripts/video-demo-tfm.mjs` para grabarlo.",
    );
  });

  const inputs = ["-i", webm];
  const filterParts = [];
  const labels = [];
  timeline.forEach((seg, i) => {
    const mp3 = path.join(AUDIO_DIR, `${seg.id}.mp3`);
    inputs.push("-i", mp3);
    const label = `a${i}`;
    filterParts.push(`[${i + 1}:a]adelay=${seg.atMs}[${label}]`);
    labels.push(`[${label}]`);
  });
  filterParts.push(
    `${labels.join("")}amix=inputs=${labels.length}:duration=longest:dropout_transition=0,volume=${labels.length}[aout]`,
  );

  console.log(`[${part}] Mezclando ${timeline.length} frases en su timestamp real…`);
  await run("ffmpeg", [
    "-y",
    ...inputs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "0:v",
    "-map",
    "[aout]",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "20",
    "-preset",
    "medium",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    outMp4,
  ]);
  return outMp4;
}

async function main() {
  const workDir = await mkdtemp(path.join(tmpdir(), "tfm-video-final-"));

  const partFiles = [];
  for (const { part, file } of PARTS) {
    partFiles.push(await buildPartVideo(part, file, workDir));
  }

  const listFile = path.join(workDir, "list.txt");
  await writeFile(
    listFile,
    partFiles.map((p) => `file '${p.replaceAll("\\", "/")}'`).join("\n"),
    "utf8",
  );

  const finalPath = path.join(VIDEO_DIR, "demo-tfm.mp4");
  console.log("Uniendo las dos partes en un único vídeo…");
  await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", finalPath]);

  console.log("Vídeo final:", finalPath);
  await rm(workDir, { recursive: true, force: true });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
