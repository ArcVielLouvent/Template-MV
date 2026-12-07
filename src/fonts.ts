import { loadFont as loadSerif } from "@remotion/google-fonts/CormorantGaramond";

// Satu keluarga serif elegan untuk seluruh teks (judul, label, micro-lore, timeline).
const upright = loadSerif("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin", "latin-ext"],
});

const italic = loadSerif("italic", {
  weights: ["400", "500"],
  subsets: ["latin", "latin-ext"],
});

export const serifFamily = upright.fontFamily;
export const fontsReady = Promise.all([upright.waitUntilDone(), italic.waitUntilDone()]);
