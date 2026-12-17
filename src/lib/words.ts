export const SKILL_WORDS = ["Just started", "Getting it", "Pretty good", "Really good", "Mastered"];
export const FEELING_WORDS = ["Miserable", "Frustrating", "Okay", "Fun", "Euphoric"];

export function wordFor(value: number, words: string[]): string {
  const i = Math.max(0, Math.min(words.length - 1, Math.round((value / 100) * (words.length - 1))));
  return words[i];
}

export function skillWord(v: number) {
  return wordFor(v, SKILL_WORDS);
}
export function feelingWord(v: number) {
  return wordFor(v, FEELING_WORDS);
}

export const SPECTRUM = [
  "#e5484d", // red
  "#f07a1a", // orange
  "#d9a400", // ochre
  "#2fa84f", // green
  "#12a594", // teal
  "#2f6feb", // blue
  "#7b5ce0", // violet
  "#d6409f", // pink
];

/** One data colour. Red means "data" everywhere in the product; the UI stays ink on bone. */
export const RED = "#d93a3f";
export const COLORS = {
  data: RED,
  skill: RED,
  feeling: RED,
  groupA: RED,
  groupB: "#1a1814",
  you: "#1a1814",
};

export const SPECTRUM_CSS = `linear-gradient(90deg,${SPECTRUM.join(",")})`;

/** Feeling 0..100 as a paint colour: miserable violet, frustrating red, okay blue, fun green, euphoric orange. */
const TINT_STOPS: [number, string][] = [
  [0, "#7b5ce0"],
  [25, "#e5484d"],
  [50, "#2f6feb"],
  [75, "#2fa84f"],
  [100, "#f07a1a"],
];
export function tintFor(feeling: number): string {
  const v = Math.max(0, Math.min(100, feeling));
  for (let i = 1; i < TINT_STOPS.length; i++) {
    const [b, cb] = TINT_STOPS[i];
    if (v <= b) {
      const [a, ca] = TINT_STOPS[i - 1];
      return mixHex(ca, cb, (v - a) / (b - a));
    }
  }
  return TINT_STOPS[TINT_STOPS.length - 1][1];
}
export function hexToRgb(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function mixHex(a: string, b: string, t: number) {
  const A = hexToRgb(a),
    B = hexToRgb(b);
  const h = (x: number) => Math.round(x).toString(16).padStart(2, "0");
  return `#${h(A[0] + (B[0] - A[0]) * t)}${h(A[1] + (B[1] - A[1]) * t)}${h(A[2] + (B[2] - A[2]) * t)}`;
}

export function tierWord(tier: number) {
  return ["First steps", "Getting there", "Solid", "Advanced", "Elite"][Math.max(0, Math.min(4, tier))];
}

export function formatCount(n: number) {
  return new Intl.NumberFormat("en-US").format(n);
}

export function peopleLine(n: number) {
  if (n === 0) return "Nobody yet";
  if (n === 1) return "1 person";
  return `${formatCount(n)} people`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
