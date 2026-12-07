/**
 * Validasi cepat sebelum render: file aset ada, timestamp valid, dan fase/lore masuk dalam durasi audio.
 * Jalankan dengan:  npm run validate
 */
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { formatTimestamp, rawConfig, resolveConfig } from "../src/config";

const publicDir = path.resolve(process.cwd(), "public");
let failed = false;

const fail = (msg: string) => {
  console.error(`  [GAGAL] ${msg}`);
  failed = true;
};
const ok = (msg: string) => console.log(`  [OK]    ${msg}`);
const warn = (msg: string) => console.warn(`  [PERHATIAN] ${msg}`);

console.log("Memeriksa config.json dan aset...\n");

const coverPath = path.join(publicDir, rawConfig.assets.cover);
const audioPath = path.join(publicDir, rawConfig.assets.audio);

if (existsSync(coverPath)) ok(`Cover ditemukan: public/${rawConfig.assets.cover}`);
else fail(`Cover tidak ditemukan: public/${rawConfig.assets.cover} (upload gambar cover ke folder public/)`);

if (existsSync(audioPath)) ok(`Audio ditemukan: public/${rawConfig.assets.audio}`);
else fail(`Audio tidak ditemukan: public/${rawConfig.assets.audio} (upload file audio ke folder public/)`);

let duration: number | null = null;

if (typeof rawConfig.video.durationInSeconds === "number" && rawConfig.video.durationInSeconds > 0) {
  duration = rawConfig.video.durationInSeconds;
  ok(`Durasi dari config.json: ${formatTimestamp(duration)}`);
} else if (existsSync(audioPath)) {
  try {
    const out = execFileSync(
      "npx",
      [
        "remotion",
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        audioPath,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    const parsed = parseFloat(out);
    if (Number.isFinite(parsed) && parsed > 0) {
      duration = parsed;
      ok(`Durasi audio terdeteksi: ${formatTimestamp(duration)}`);
    }
  } catch {
    warn("Durasi audio tidak bisa dibaca di sini; validasi timestamp terhadap durasi dilewati.");
  }
}

try {
  const resolved = resolveConfig(duration ?? 24 * 3600);
  ok(`${resolved.phases.length} fase dan ${resolved.microLore.length} teks micro-lore valid`);
  if (duration !== null) resolved.warnings.forEach(warn);
} catch (e) {
  fail((e as Error).message);
}

console.log("");
if (failed) {
  console.error("Validasi gagal. Perbaiki hal di atas, lalu coba lagi.");
  process.exit(1);
}
console.log("Semua pemeriksaan lolos.");
