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

export const COLORS = {
  skill: "#2f6feb",
  feeling: "#e5484d",
  groupA: "#12a594",
  groupB: "#d6409f",
  you: "#1a1814",
};

export const SPECTRUM_CSS = `linear-gradient(90deg,${SPECTRUM.join(",")})`;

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
