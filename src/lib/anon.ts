"use client";

const KEY = "lc_anon";

/** A stable per-browser key for anonymous contributions and reports. */
export function anonKey(): string {
  if (typeof window === "undefined") return "server";
  let k = localStorage.getItem(KEY);
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem(KEY, k);
  }
  return k;
}

export function markDrawn(slug: string) {
  localStorage.setItem(`lc_drawn:${slug}`, "1");
}
export function hasDrawn(slug: string) {
  return typeof window !== "undefined" && localStorage.getItem(`lc_drawn:${slug}`) === "1";
}
