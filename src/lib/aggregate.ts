import { quantileSorted } from "d3";
import { GRID } from "./time";
import { interp } from "./smoothing";
import type { Contribution, CrowdCurve, CrowdPoint, Filters, LadderStat, Marker, Placement } from "./types";

export const MIN_PEOPLE = 5;

/** Skill level (0..100) a tier puts you at. The space between is where you were working toward the next one. */
export const TIER_LEVEL = [10, 30, 52, 74, 95];
const START_LEVEL = 3;

export function applyFilters(cs: Contribution[], f: Filters | undefined): Contribution[] {
  if (!f) return cs;
  return cs.filter((c) => {
    if (f.age?.length && (!c.age_band || !f.age.includes(c.age_band))) return false;
    if (f.gender?.length && (!c.gender || !f.gender.includes(c.gender))) return false;
    if (f.prior !== undefined && c.prior_experience !== f.prior) return false;
    if (f.how && c.learned_how !== f.how) return false;
    if (f.intensity?.length && (!c.intensity || !f.intensity.includes(c.intensity))) return false;
    return true;
  });
}

const lg = (t: number) => Math.log1p(t / 30);

/**
 * Skill over time, computed from the markers someone placed. Nobody draws this line: each marker you hit
 * lifts you to its tier's level at the time you hit it; between markers you rise toward the next one;
 * after the last one you sit where you are. That plateau at the end is the honest part.
 */
export function skillFromPlacements(placements: Placement[], markers: Pick<Marker, "id" | "tier" | "counts">[], times: number[], duration: number): number[] {
  const tierOf = new Map(markers.filter((m) => m.counts).map((m) => [m.id, m.tier]));
  const hits = placements
    .filter((p) => tierOf.has(p.marker_id))
    .map((p) => ({ t: Math.min(duration, Math.max(0, p.t_days)), level: TIER_LEVEL[tierOf.get(p.marker_id)!] }))
    .sort((a, b) => a.t - b.t);
  // running max: a lower marker hit later doesn't drop you
  const knots: { t: number; v: number }[] = [{ t: 0, v: START_LEVEL }];
  let cur = START_LEVEL;
  for (const h of hits) {
    if (h.level <= cur) continue;
    cur = h.level;
    knots.push({ t: h.t, v: cur });
  }
  if (knots[knots.length - 1].t < duration) knots.push({ t: duration, v: cur });
  const xs = knots.map((k) => lg(k.t));
  const ys = knots.map((k) => k.v);
  return times.map((t) => {
    const v = interp(xs, ys, lg(Math.min(t, duration)));
    return Math.round(v ?? cur);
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

/** For each marker: when people got there, and how many of those far enough in have it. */
export function ladderStats(cs: Contribution[], markerIds: string[]): LadderStat[] {
  return markerIds.map((id) => {
    const times = cs.flatMap((c) => c.placements.filter((p) => p.marker_id === id).map((p) => p.t_days)).sort((a, b) => a - b);
    const n = times.length;
    const stat: LadderStat = { marker_id: id, n, total: cs.length, share: null, p25: null, median: null, p75: null, times: null };
    if (n >= MIN_PEOPLE) {
      stat.p25 = quantileSorted(times, 0.25) ?? null;
      stat.median = quantileSorted(times, 0.5) ?? null;
      stat.p75 = quantileSorted(times, 0.75) ?? null;
      const horizon = stat.median ?? 0;
      const eligible = cs.filter((c) => c.duration_days >= horizon);
      if (eligible.length >= MIN_PEOPLE) stat.share = eligible.filter((c) => c.placements.some((p) => p.marker_id === id)).length / eligible.length;
    } else if (n > 0 && cs.length < MIN_PEOPLE) {
      stat.times = times;
    }
    return stat;
  });
}

export function crowdCurve(all: Contribution[], filters?: Filters, markerIds: string[] = []): CrowdCurve {
  const cs = applyFilters(all, filters).filter((c) => !c.hidden);
  const maxDays = cs.reduce((m, c) => Math.max(m, c.duration_days), 0);
  const ladder = ladderStats(cs, markerIds);
  if (cs.length < MIN_PEOPLE) {
    return {
      count: cs.length,
      skill: [],
      feeling: [],
      individuals: cs.map((c) => ({ times: c.times, skill: c.skill, feeling: c.feeling })),
      maxDays,
      ladder,
    };
  }
  return {
    count: cs.length,
    skill: series(cs, "skill"),
    feeling: series(cs, "feeling"),
    individuals: null,
    maxDays,
    ladder,
  };
}

/** Median skill sampled onto a short grid for sparklines. */
export function sparkline(all: Contribution[], n = 24): number[] | null {
  const cs = all.filter((c) => !c.hidden);
  if (!cs.length) return null;
  const maxDays = cs.reduce((m, c) => Math.max(m, c.duration_days), 0);
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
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

/** Typical feeling late on (the last third of the typical path), for tinting a room. */
export function mood(all: Contribution[]): number | null {
  const cs = all.filter((c) => !c.hidden);
  if (cs.length < MIN_PEOPLE) return null;
  const vals: number[] = [];
  for (const c of cs) {
    const from = Math.floor(c.feeling.length * 0.66);
    for (let i = from; i < c.feeling.length; i++) vals.push(c.feeling[i]);
  }
  vals.sort((a, b) => a - b);
  return quantileSorted(vals, 0.5) ?? null;
}

/** Preview of the typical path if one more curve is added. */
export function withExtra(all: Contribution[], extra: Contribution, markerIds: string[] = []): CrowdCurve {
  return crowdCurve([...all, extra], undefined, markerIds);
}
