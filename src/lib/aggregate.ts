import { quantileSorted } from "d3";
import { GRID } from "./time";
import { interp } from "./smoothing";
import type { Contribution, CrowdCurve, CrowdPoint, Filters } from "./types";

export const MIN_PEOPLE = 5;

export function applyFilters(cs: Contribution[], f: Filters | undefined): Contribution[] {
  if (!f) return cs;
  return cs.filter((c) => {
    if (f.age?.length && (!c.age_band || !f.age.includes(c.age_band))) return false;
    if (f.gender?.length && (!c.gender || !f.gender.includes(c.gender))) return false;
    if (f.prior !== undefined && c.prior_experience !== f.prior) return false;
    if (f.how && c.learned_how !== f.how) return false;
    return true;
  });
}

function series(cs: Contribution[], key: "skill" | "feeling"): CrowdPoint[] {
  const out: CrowdPoint[] = [];
  for (const t of GRID) {
    const vals: number[] = [];
    for (const c of cs) {
      if (t > c.duration_days) continue;
      const v = interp(c.times, c[key], t);
      if (v != null) vals.push(v);
    }
    if (vals.length < MIN_PEOPLE) continue;
    vals.sort((a, b) => a - b);
    out.push({
      t,
      median: quantileSorted(vals, 0.5) ?? 0,
      p25: quantileSorted(vals, 0.25) ?? 0,
      p75: quantileSorted(vals, 0.75) ?? 0,
      n: vals.length,
    });
  }
  return out;
}

export function crowdCurve(all: Contribution[], filters?: Filters): CrowdCurve {
  const cs = applyFilters(all, filters).filter((c) => !c.hidden);
  const maxDays = cs.reduce((m, c) => Math.max(m, c.duration_days), 0);
  if (cs.length < MIN_PEOPLE) {
    return {
      count: cs.length,
      skill: [],
      feeling: [],
      individuals: cs.map((c) => ({ times: c.times, skill: c.skill, feeling: c.feeling })),
      maxDays,
    };
  }
  return {
    count: cs.length,
    skill: series(cs, "skill"),
    feeling: series(cs, "feeling"),
    individuals: null,
    maxDays,
  };
}

/** Median skill sampled onto a short grid for sparklines. */
export function sparkline(all: Contribution[], n = 24): number[] | null {
  const cs = all.filter((c) => !c.hidden);
  if (!cs.length) return null;
  const maxDays = cs.reduce((m, c) => Math.max(m, c.duration_days), 0);
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
    // log-ish spacing across the span
    const frac = Math.expm1((i / (n - 1)) * Math.log1p(maxDays / 30)) * 30;
    const t = Math.min(maxDays, frac);
    const vals: number[] = [];
    for (const c of cs) {
      if (t > c.duration_days) continue;
      const v = interp(c.times, c.skill, t);
      if (v != null) vals.push(v);
    }
    if (!vals.length) {
      pts.push(pts.length ? pts[pts.length - 1] : 0);
      continue;
    }
    vals.sort((a, b) => a - b);
    pts.push(quantileSorted(vals, 0.5) ?? 0);
  }
  return pts;
}

/** Preview of the typical path if one more curve is added. */
export function withExtra(all: Contribution[], extra: Contribution): CrowdCurve {
  return crowdCurve([...all, extra]);
}
