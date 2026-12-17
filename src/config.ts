import rawJson from "../config.json";

/* ------------------------------------------------------------------ */
/*  Tipe untuk config.json                                             */
/* ------------------------------------------------------------------ */

export type RawConfig = {
  video: {
    fps: number;
    width: number;
    height: number;
    /** null = ikuti durasi file audio */
    durationInSeconds: number | null;
    fadeInSeconds: number;
    fadeOutSeconds: number;
  };
  assets: {
    cover: string;
    audio: string;
  };
  /** Opsional. volume 0 sampai 1 (default 1). Turunkan sedikit (mis. 0.9) bila true peak terlalu tinggi. */
  audio?: { volume?: number };
  /** Opsional. Bila ada, video memakai adegan paralaks kedalaman (lihat src/components/Scene.tsx) menggantikan Background/Particles. */
  scene?: {
    dir?: string;
    letterboxTop?: number;
    letterboxBottom?: number;
    offsetY?: number;
    swayX?: number;
    swayY?: number;
    pushIn?: number;
    fogOpacity?: number;
    dustOpacity?: number;
    rippleStrength?: number;
    grain?: number;
  };
  title: string;
  subtitle: string;
  phases: { time: string; name: string }[];
  microLore: { start: string; end: string; text: string }[];
  style: {
    accentColor: string;
    textColor: string;
    zoomFrom: number;
    zoomTo: number;
    particleCount: number;
    particleOpacity: number;
    darkness: number;
    waveformOpacity: number;
  };
};

export type Phase = { name: string; start: number; end: number };
export type LoreItem = { start: number; end: number; text: string };

export type ResolvedConfig = Omit<RawConfig, "phases" | "microLore"> & {
  durationInSeconds: number;
  phases: Phase[];
  microLore: LoreItem[];
  warnings: string[];
};

export const rawConfig = rawJson as unknown as RawConfig;

/* ------------------------------------------------------------------ */
/*  Parser timestamp "MM:SS" (juga menerima "H:MM:SS" dan "SS")        */
/* ------------------------------------------------------------------ */

export const parseTimestamp = (value: string, where: string): number => {
  if (typeof value !== "string") {
    throw new Error(`${where}: timestamp harus berupa string "MM:SS", dapat ${JSON.stringify(value)}`);
  }
  const parts = value.trim().split(":");
  if (parts.length < 1 || parts.length > 3 || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) {
    throw new Error(`${where}: timestamp "${value}" tidak valid. Gunakan format "MM:SS", contoh "03:25".`);
  }
  const nums = parts.map(Number);
  let seconds = 0;
  for (const n of nums) seconds = seconds * 60 + n;
  if (parts.length >= 2 && nums[nums.length - 1] >= 60) {
    throw new Error(`${where}: detik pada "${value}" harus kurang dari 60.`);
  }
  return seconds;
};

export const formatTimestamp = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
};

/* ------------------------------------------------------------------ */
/*  Validasi + normalisasi terhadap durasi nyata                       */
/* ------------------------------------------------------------------ */

export const resolveConfig = (
  durationInSeconds: number,
  cfg: RawConfig = rawConfig,
): ResolvedConfig => {
  const warnings: string[] = [];

  if (!cfg.title?.trim()) throw new Error('config.json: "title" tidak boleh kosong.');
  if (!cfg.assets?.cover) throw new Error('config.json: "assets.cover" wajib diisi.');
  if (!cfg.assets?.audio) throw new Error('config.json: "assets.audio" wajib diisi.');
  const vol = cfg.audio?.volume;
  if (vol !== undefined && (typeof vol !== "number" || vol < 0 || vol > 1)) {
    throw new Error('config.json: "audio.volume" harus angka antara 0 dan 1.');
  }
  if (!Array.isArray(cfg.phases) || cfg.phases.length === 0) {
    throw new Error('config.json: "phases" minimal berisi satu fase.');
  }

  // ----- Fase -----
  const parsedPhases = cfg.phases.map((p, i) => ({
    name: p.name,
    start: parseTimestamp(p.time, `phases[${i}].time`),
  }));

  for (let i = 1; i < parsedPhases.length; i++) {
    if (parsedPhases[i].start <= parsedPhases[i - 1].start) {
      throw new Error(
        `phases[${i}] ("${parsedPhases[i].name}") dimulai pada ${formatTimestamp(parsedPhases[i].start)}, ` +
          `harus setelah fase sebelumnya (${formatTimestamp(parsedPhases[i - 1].start)}). Urutkan secara menaik.`,
      );
    }
  }

  if (parsedPhases[0].start !== 0) {
    warnings.push(
      `Fase pertama dimulai pada ${formatTimestamp(parsedPhases[0].start)}, bukan 00:00. ` +
        `Fase pertama akan diperlebar agar mulai dari 00:00.`,
    );
    parsedPhases[0].start = 0;
  }

  const phases: Phase[] = [];
  parsedPhases.forEach((p, i) => {
    if (p.start >= durationInSeconds) {
      warnings.push(
        `Fase "${p.name}" (${formatTimestamp(p.start)}) berada di luar durasi video ` +
          `(${formatTimestamp(durationInSeconds)}) dan dilewati.`,
      );
      return;
    }
    const next = parsedPhases[i + 1];
    const end = next && next.start < durationInSeconds ? next.start : durationInSeconds;
    phases.push({ name: p.name, start: p.start, end });
  });

  // ----- Micro-lore -----
  const microLore: LoreItem[] = [];
  (cfg.microLore ?? []).forEach((l, i) => {
    const start = parseTimestamp(l.start, `microLore[${i}].start`);
    const end = parseTimestamp(l.end, `microLore[${i}].end`);
    if (end <= start) {
      throw new Error(`microLore[${i}]: "end" (${l.end}) harus lebih besar dari "start" (${l.start}).`);
    }
    if (start >= durationInSeconds) {
      warnings.push(`microLore[${i}] mulai pada ${l.start}, di luar durasi video, dan dilewati.`);
      return;
    }
    if (end > durationInSeconds) {
      warnings.push(`microLore[${i}] berakhir pada ${l.end}, melewati durasi video; dipotong sampai akhir.`);
    }
    microLore.push({ start, end: Math.min(end, durationInSeconds), text: l.text });
  });

  microLore.sort((a, b) => a.start - b.start);
  for (let i = 1; i < microLore.length; i++) {
    if (microLore[i].start < microLore[i - 1].end) {
      warnings.push(
        `Dua teks micro-lore tumpang tindih di sekitar ${formatTimestamp(microLore[i].start)}. ` +
          `Teks akan saling menimpa; beri jeda agar tampil bersih.`,
      );
    }
  }

  return { ...cfg, durationInSeconds, phases, microLore, warnings };
};
