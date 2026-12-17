import { interp } from "./smoothing";
import { MONTH, WEEK, YEAR, formatDays } from "./time";
import type { Contribution, CrowdCurve, CrowdPoint, LadderStat, Marker, Story } from "./types";

function med(points: CrowdPoint[]) {
  return { xs: points.map((p) => p.t), ys: points.map((p) => p.median) };
}

function phrase(d: number) {
  if (d < 2 * WEEK) return `day ${Math.max(1, Math.round(d))}`;
  if (d < 2 * MONTH) return `week ${Math.round(d / WEEK)}`;
  if (d < YEAR) return `month ${Math.max(1, Math.round(d / MONTH))}`;
  return `year ${Math.max(1, Math.round(d / YEAR))}`;
}

/** Where the typical path flattens out (slope in stretched time is smallest), ignoring the ends. */
export function wallAt(crowd: CrowdCurve): number | null {
  const pts = crowd.skill;
  if (pts.length < 8) return null;
  const lo = Math.floor(pts.length * 0.15),
    hi = Math.ceil(pts.length * 0.85);
  let best = -1,
    bestSlope = Infinity;
  for (let i = lo; i < hi - 2; i++) {
    const dx = Math.log1p(pts[i + 2].t / 30) - Math.log1p(pts[i].t / 30);
    const dy = pts[i + 2].median - pts[i].median;
    const slope = dy / Math.max(dx, 1e-6);
    if (slope < bestSlope) {
      bestSlope = slope;
      best = i + 1;
    }
  }
  return best >= 0 ? pts[best].t : null;
}

/** Where feeling is at its lowest. */
export function lowPointAt(crowd: CrowdCurve): number | null {
  const pts = crowd.feeling;
  if (pts.length < 4) return null;
  let best = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i].median < pts[best].median) best = i;
  return pts[best].t;
}

/** First time the typical path reaches a level (0..100). */
export function reachAt(points: CrowdPoint[], level: number): number | null {
  for (let i = 1; i < points.length; i++) {
    if (points[i].median >= level) {
      const a = points[i - 1],
        b = points[i];
      const f = (level - a.median) / Math.max(1e-6, b.median - a.median);
      return a.t + (b.t - a.t) * Math.max(0, Math.min(1, f));
    }
  }
  return null;
}

export function reachAtMine(times: number[], values: number[], level: number): number | null {
  for (let i = 1; i < times.length; i++) {
    if (values[i] >= level) {
      const f = (level - values[i - 1]) / Math.max(1e-6, values[i] - values[i - 1]);
      return times[i - 1] + (times[i] - times[i - 1]) * Math.max(0, Math.min(1, f));
    }
  }
  return null;
}

export function pct(x: number) {
  return `${Math.round(x * 100)}%`;
}

/** "Most surfers get barreled around year 2. A third never have." */
export function markerLine(m: Pick<Marker, "label">, st: LadderStat, noun: string): string | null {
  if (st.median == null) return null;
  const n = noun || "people";
  const verb = m.label.charAt(0).toLowerCase() + m.label.slice(1);
  const base = `Most ${n} have ${pastToPresentPerfect(verb)} by ${phrase(st.median)}.`;
  if (st.share != null && st.share < 0.85) return `${base} ${st.share < 0.5 ? "Most" : pct(1 - st.share) + " of them"} ${st.share < 0.5 ? "never do" : "never have"}.`;
  return base;
}

/** Markers are written in the past ("Got barreled"); the sentences need "have got barreled". Good enough. */
function pastToPresentPerfect(v: string) {
  return v;
}

/** The marker with the widest story in this room: a middle rung with a spread, else the top rung people reached. */
export function headlineMarker(markers: Pick<Marker, "id" | "label" | "tier" | "counts">[], ladder: LadderStat[]): { marker: Pick<Marker, "id" | "label" | "tier" | "counts">; stat: LadderStat } | null {
  const by = new Map(ladder.map((l) => [l.marker_id, l]));
  const cands = markers
    .filter((m) => m.counts)
    .map((m) => ({ marker: m, stat: by.get(m.id) }))
    .filter((x): x is { marker: Pick<Marker, "id" | "label" | "tier" | "counts">; stat: LadderStat } => !!x.stat && x.stat.median != null);
  if (!cands.length) return null;
  const mid = cands.filter((c) => c.marker.tier === 2 || c.marker.tier === 3);
  const pool = mid.length ? mid : cands;
  return pool.sort((a, b) => (b.stat.share == null ? 0 : 1 - b.stat.share) - (a.stat.share == null ? 0 : 1 - a.stat.share))[0];
}

/** One teaser line for an index row or wall label. Deterministic per slug so it doesn't flicker. */
export function teaser(crowd: CrowdCurve, markers: Pick<Marker, "id" | "label" | "tier" | "counts">[], noun: string, seed: string): string | null {
  if (crowd.count < 5) return null;
  const n = noun || "people";
  const lines: string[] = [];
  const hm = headlineMarker(markers, crowd.ladder);
  if (hm) {
    const l = markerLine(hm.marker, hm.stat, n);
    if (l) lines.push(l, l);
  }
  const wall = wallAt(crowd);
  if (wall) lines.push(`Most ${n} hit a wall around ${phrase(wall)}.`);
  const low = lowPointAt(crowd);
  if (low) lines.push(`The low point comes around ${phrase(low)}.`);
  const good = reachAt(crowd.skill, 50);
  if (good) lines.push(`It takes most ${n} about ${formatDays(good)} to get pretty good.`);
  const fun = reachAt(crowd.feeling, 75);
  if (fun) lines.push(`It starts being fun around ${phrase(fun)}.`);
  if (!lines.length) return null;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return lines[h % lines.length];
}

export interface Seed {
  kind: "wall" | "low" | "fun" | "people" | "story" | "compare" | "related" | "draw" | "marker";
  title: string;
  text: string;
  href: string;
  t?: number;
}

/** Little seeds of curiosity for a topic page: where to go next. */
export function seeds(opts: { slug: string; noun: string; crowd: CrowdCurve; markers: Pick<Marker, "id" | "label" | "tier" | "counts">[]; stories: Story[]; byAge: { band: string; label: string; crowd: CrowdCurve }[]; related: { slug: string; name: string; shared: number }[] }): Seed[] {
  const { slug, noun, crowd, markers, stories, byAge, related } = opts;
  const n = noun || "people";
  const out: Seed[] = [];
  const near = (t: number) => stories.filter((s) => Math.abs(Math.log1p(s.t_days / 30) - Math.log1p(t / 30)) < 0.4);

  // the rarest rung people still reach
  const by = new Map(crowd.ladder.map((l) => [l.marker_id, l]));
  const rare = markers
    .filter((m) => m.counts && m.tier >= 3)
    .map((m) => ({ m, st: by.get(m.id) }))
    .filter((x) => x.st?.median != null && x.st.share != null)
    .sort((a, b) => a.st!.share! - b.st!.share!)[0];
  if (rare) {
    const k = stories.filter((s) => s.marker_id === rare.m.id).length;
    out.push({ kind: "marker", t: rare.st!.median!, title: `${rare.m.label}: ${pct(rare.st!.share!)} of ${n} ever do`, text: k ? `${k} ${k === 1 ? "person" : "people"} told the story of that day.` : `Those who did got there around ${phrase(rare.st!.median!)}. Nobody has told that story yet.`, href: `/curve/${slug}?t=${Math.round(rare.st!.median!)}` });
  }

  const wall = wallAt(crowd);
  if (wall) {
    const k = near(wall).length;
    out.push({ kind: "wall", t: wall, title: `The wall, around ${phrase(wall)}`, text: k ? `${k} ${k === 1 ? "person" : "people"} pinned a story right there. What were they going through?` : `Most ${n} slow down here. Nobody has told that story yet.`, href: `/curve/${slug}?t=${Math.round(wall)}` });
  }
  const low = lowPointAt(crowd);
  if (low && (!wall || Math.abs(Math.log1p(low / 30) - Math.log1p(wall / 30)) > 0.5)) {
    const k = near(low).length;
    out.push({ kind: "low", t: low, title: `The low point, ${phrase(low)}`, text: k ? `This is where ${n} felt worst. ${k} ${k === 1 ? "story" : "stories"} from the bottom.` : `This is where ${n} felt worst. The ones who kept going are the ones on the wall.`, href: `/curve/${slug}?t=${Math.round(low)}` });
  }
  const fun = reachAt(crowd.feeling, 72);
  if (fun) out.push({ kind: "fun", t: fun, title: `When it clicks, ${phrase(fun)}`, text: `The typical path turns fun here. Drag to it and read who was there.`, href: `/curve/${slug}?t=${Math.round(fun)}` });

  // a group that surprises
  const groups = byAge.filter((g) => g.crowd.skill.length);
  if (groups.length >= 2) {
    const all = reachAt(crowd.skill, 50);
    let best: { label: string; t: number; delta: number } | null = null;
    for (const g of groups) {
      const t = reachAt(g.crowd.skill, 50);
      if (t && all) {
        const delta = Math.log1p(t / 30) - Math.log1p(all / 30);
        if (!best || Math.abs(delta) > Math.abs(best.delta)) best = { label: g.label, t, delta };
      }
    }
    if (best && Math.abs(best.delta) > 0.15) {
      out.push({ kind: "compare", title: `${best.label.replace(/^./, (c) => c.toUpperCase())} ${best.delta < 0 ? "got there faster" : "took the scenic route"}`, text: `${n.replace(/^./, (c) => c.toUpperCase())} who ${best.label} reached pretty good at ${formatDays(best.t)}. Compare them with everyone else.`, href: `/curve/${slug}?a_age=${byAge.find((g) => g.label === best!.label)?.band}&b_age=` });
    }
  }

  // a person worth meeting
  const liked = stories.filter((s) => s.author).sort((a, b) => b.likes_count - a.likes_count)[0];
  if (liked?.author) out.push({ kind: "people", title: `Meet ${liked.author.display_name}`, text: `“${liked.text.length > 90 ? liked.text.slice(0, 88) + "…" : liked.text}”`, href: `/u/${liked.author.username}` });

  for (const r of related.slice(0, 2)) out.push({ kind: "related", title: `They also drew ${r.name}`, text: `${r.shared} of the ${n} here drew that curve too. See if the shape rhymes.`, href: `/curve/${r.slug}` });

  if (crowd.count < 5) out.unshift({ kind: "draw", title: "Early days", text: `Only ${crowd.count} ${crowd.count === 1 ? "person has" : "people have"} drawn this. Yours would change the shape.`, href: `/curve/${slug}/draw` });
  return out.slice(0, 5);
}

/** "You reached Pretty good at month 4 · most take month 7" style chips for the reveal. */
export function revealStats(mine: { times: number[]; skill: number[]; feeling: number[]; duration_days: number }, crowd: CrowdCurve, noun: string): string[] {
  const n = noun || "people";
  const out: string[] = [];
  if (!crowd.skill.length) return out;
  const myGood = reachAtMine(mine.times, mine.skill, 50);
  const theirGood = reachAt(crowd.skill, 50);
  if (myGood && theirGood) out.push(`You got to pretty good at ${phrase(myGood)} · most ${n} take until ${phrase(theirGood)}`);
  else if (!myGood && theirGood) out.push(`You haven't called yourself pretty good yet · most ${n} do by ${phrase(theirGood)}`);
  let myLow = 0;
  for (let i = 1; i < mine.feeling.length; i++) if (mine.feeling[i] < mine.feeling[myLow]) myLow = i;
  const theirLow = lowPointAt(crowd);
  if (theirLow) out.push(`Your low point was ${phrase(mine.times[myLow])} · for most ${n} it's ${phrase(theirLow)}`);
  const { xs, ys } = med(crowd.feeling);
  const endT = Math.min(mine.duration_days, crowd.maxDays);
  const myEnd = mine.feeling[mine.feeling.length - 1];
  const theirEnd = interp(xs, ys, endT);
  if (theirEnd != null) out.push(myEnd > theirEnd + 10 ? `You're enjoying it more than most ${n} at this point` : myEnd < theirEnd - 10 ? `You're enjoying it less than most ${n} at this point. Honest.` : `You feel about the same as most ${n} at this point`);
  return out.slice(0, 3);
}

/** "A dip. Everybody has one." style captions while drawing. */
export function drawCaption(values: (number | null)[], kind: "skill" | "feeling"): string {
  const drawn = values.filter((v): v is number => v != null);
  const n = values.length;
  if (drawn.length === 0) return kind === "skill" ? "Start at the left. Honest beats pretty." : "Where did your head start? Most people start higher than they end up a month later.";
  if (drawn.length >= n) return kind === "skill" ? "That's your road. Next: how it felt." : "That's the inside of it. Ready to see everyone else?";
  const last = drawn.slice(-6);
  const first = last[0],
    end = last[last.length - 1];
  const range = Math.max(...last) - Math.min(...last);
  if (end < first - 9) return kind === "skill" ? "A dip. Everybody has one." : "Down it goes. This is where the stories live.";
  if (end > first + 14) return kind === "skill" ? "Something clicked." : "Oh, it turned. What happened?";
  if (range < 4 && last.length === 6) return kind === "skill" ? "A plateau. Most people stop here. You didn't." : "Flat. The grind. Keep going.";
  if (drawn.length > n * 0.8) return "Almost there. Where are you now?";
  return kind === "skill" ? "Keep dragging. Every bump counts." : "Keep going. Nobody's grading this.";
}

/** Topics that share contributors with this one. */
export function relatedTopics(mine: Contribution[], all: { topicId: string; slug: string; name: string; contributions: Contribution[] }[], topicId: string) {
  const keys = new Set(mine.map((c) => c.user_id ?? c.anon_key).filter(Boolean));
  return all
    .filter((t) => t.topicId !== topicId)
    .map((t) => ({ slug: t.slug, name: t.name, shared: t.contributions.filter((c) => keys.has(c.user_id ?? c.anon_key)).length }))
    .filter((t) => t.shared > 0)
    .sort((a, b) => b.shared - a.shared);
}
