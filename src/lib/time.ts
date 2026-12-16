import { scaleSymlog } from "d3";

export const DAY = 1;
export const WEEK = 7;
export const MONTH = 30.4375;
export const YEAR = 365.25;
export const MAX_DAYS = Math.round(50 * YEAR);

/** Fixed log-spaced grid (in days) that every contribution is resampled onto. */
export const GRID: number[] = (() => {
  const pts = [0];
  const n = 60;
  const a = Math.log(3);
  const b = Math.log(MAX_DAYS);
  for (let i = 0; i < n; i++) pts.push(Math.round(Math.exp(a + ((b - a) * i) / (n - 1))));
  return Array.from(new Set(pts)).sort((x, y) => x - y);
})();

/** Stretched time scale: early months get more room. */
export function timeScale(maxDays: number, range: [number, number]) {
  return scaleSymlog<number>().domain([0, Math.max(maxDays, 14)]).range(range).constant(30);
}

export function formatDays(d: number, opts: { short?: boolean } = {}): string {
  const s = opts.short;
  if (d < 1) return "day 1";
  if (d < 6.5) return s ? `d${Math.round(d)}` : `day ${Math.round(d)}`;
  if (d < 6 * WEEK) {
    const w = Math.round(d / WEEK);
    return s ? `${w}w` : `${w} ${w === 1 ? "week" : "weeks"}`;
  }
  if (d < 23 * MONTH) {
    const m = Math.round(d / MONTH);
    return s ? `${m}mo` : `${m} ${m === 1 ? "month" : "months"}`;
  }
  const y = d / YEAR;
  const yr = y < 10 ? Math.round(y * 2) / 2 : Math.round(y);
  const txt = yr % 1 === 0 ? `${yr}` : `${yr}`;
  return s ? `${txt}y` : `${txt} ${yr === 1 ? "year" : "years"}`;
}

/** "MONTH 7", "YEAR 2", "WEEK 3" for readouts. */
export function readoutTime(d: number): string {
  if (d < 2 * WEEK) return `DAY ${Math.max(1, Math.round(d))}`;
  if (d < 2 * MONTH) return `WEEK ${Math.round(d / WEEK)}`;
  if (d < YEAR) return `MONTH ${Math.max(1, Math.round(d / MONTH))}`;
  const y = Math.floor(d / YEAR);
  const rem = d - y * YEAR;
  if (rem < MONTH) return `YEAR ${Math.max(1, y)}`;
  return `YEAR ${y} · MONTH ${Math.round(rem / MONTH)}`;
}

/** Axis ticks that make sense for a span, thinned so labels don't collide. */
export function timeTicks(maxDays: number, px?: (d: number) => number, minGap = 64): number[] {
  const candidates = [
    WEEK,
    2 * WEEK,
    MONTH,
    3 * MONTH,
    6 * MONTH,
    YEAR,
    2 * YEAR,
    5 * YEAR,
    10 * YEAR,
    20 * YEAR,
    50 * YEAR,
  ];
  const inside = candidates.filter((t) => t <= maxDays * 1.02);
  if (!px) return inside.length <= 6 ? inside : inside.filter((_, i) => i % 2 === inside.length % 2 || i === inside.length - 1);
  // keep the last tick, then walk backwards keeping anything far enough from the previous kept tick
  const out: number[] = [];
  let lastX = Infinity;
  for (let i = inside.length - 1; i >= 0; i--) {
    const xx = px(inside[i]);
    if (lastX - xx >= minGap) {
      out.unshift(inside[i]);
      lastX = xx;
    }
  }
  return out;
}

/** Options for "How long have you been at it?" */
export const DURATION_OPTIONS: { label: string; days: number }[] = [
  { label: "A few weeks", days: 21 },
  { label: "3 months", days: Math.round(3 * MONTH) },
  { label: "6 months", days: Math.round(6 * MONTH) },
  { label: "1 year", days: Math.round(YEAR) },
  { label: "2 years", days: Math.round(2 * YEAR) },
  { label: "5 years", days: Math.round(5 * YEAR) },
  { label: "10 years", days: Math.round(10 * YEAR) },
  { label: "20+ years", days: Math.round(20 * YEAR) },
];
