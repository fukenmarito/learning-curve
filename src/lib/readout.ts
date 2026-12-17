import { interp } from "./smoothing";
import { YEAR, MONTH } from "./time";
import type { CrowdCurve, CrowdPoint, Marker, Placement } from "./types";

function crowdAt(points: CrowdPoint[], t: number): number | null {
  if (!points.length) return null;
  return interp(
    points.map((p) => p.t),
    points.map((p) => p.median),
    t,
  );
}

export interface Readout {
  headline: string; // uppercase readout line
  sentence: string; // share-image sentence
}

function whenWord(d: number) {
  if (d < 2 * 7) return `day ${Math.max(1, Math.round(d))}`;
  if (d < 2 * MONTH) return `week ${Math.round(d / 7)}`;
  if (d < YEAR) return `month ${Math.max(1, Math.round(d / MONTH))}`;
  return `year ${Math.max(1, Math.round(d / YEAR))}`;
}

/** Plain-words comparison of a person's path against the crowd. Leads with their highest marker when the room knows it. */
export function compareReadout(
  mine: { times: number[]; skill: number[]; feeling: number[]; duration_days: number; placements?: Placement[] },
  crowd: CrowdCurve,
  markers: Pick<Marker, "id" | "label" | "tier" | "counts">[],
  peopleNoun: string,
): Readout {
  const noun = peopleNoun || "people on this curve";
  if (!crowd.skill.length) {
    return {
      headline: `YOU'RE ONE OF THE FIRST ON THIS LADDER`,
      sentence: `I was one of the first on this ladder`,
    };
  }
  // the highest marker they placed that the crowd has a spread for
  const by = new Map(crowd.ladder.map((l) => [l.marker_id, l]));
  const top = (mine.placements ?? [])
    .map((p) => ({ p, m: markers.find((m) => m.id === p.marker_id), st: by.get(p.marker_id) }))
    .filter((x) => x.m?.counts && x.st?.median != null)
    .sort((a, b) => b.m!.tier - a.m!.tier || a.p.t_days - b.p.t_days)[0];
  if (top) {
    const verb = top.m!.label.charAt(0).toLowerCase() + top.m!.label.slice(1);
    const ratio = Math.log1p(top.p.t_days / 30) - Math.log1p(top.st!.median! / 30);
    if (ratio < -0.25) return { headline: `${top.m!.label.toUpperCase()} BY ${whenWord(top.p.t_days).toUpperCase()} · MOST ${noun.toUpperCase()} TAKE UNTIL ${whenWord(top.st!.median!).toUpperCase()}`, sentence: `I ${verb} by ${whenWord(top.p.t_days)}. Most ${noun} take until ${whenWord(top.st!.median!)}` };
    if (ratio > 0.25) return { headline: `${top.m!.label.toUpperCase()} AT ${whenWord(top.p.t_days).toUpperCase()} · LATER THAN MOST, STILL DID IT`, sentence: `I ${verb} at ${whenWord(top.p.t_days)}. Later than most ${noun}, still did it` };
    return { headline: `${top.m!.label.toUpperCase()} AT ${whenWord(top.p.t_days).toUpperCase()} · RIGHT WITH MOST ${noun.toUpperCase()}`, sentence: `I ${verb} at ${whenWord(top.p.t_days)}, right with most ${noun}` };
  }
  const horizon = Math.min(mine.duration_days, YEAR);
  const when = horizon >= YEAR - 1 ? "in year 1" : horizon >= 2 * MONTH ? `in the first ${Math.round(horizon / MONTH)} months` : "in the first weeks";
  const my = interp(mine.times, mine.skill, horizon);
  const theirs = crowdAt(crowd.skill, horizon);
  if (my == null || theirs == null) {
    return { headline: `YOUR CURVE IS ON THE WALL`, sentence: `I drew my ${noun} curve` };
  }
  const diff = my - theirs;
  if (diff > 10) {
    return {
      headline: `YOU GOT GOOD FASTER THAN MOST ${noun.toUpperCase()} ${when.toUpperCase()}`,
      sentence: `I got good faster than most ${noun} ${when}`,
    };
  }
  if (diff < -10) {
    const myF = interp(mine.times, mine.feeling, horizon);
    const theirF = crowdAt(crowd.feeling, horizon);
    if (myF != null && theirF != null && myF > theirF + 10) {
      return {
        headline: `SLOWER THAN MOST ${noun.toUpperCase()}, BUT HAVING MORE FUN`,
        sentence: `I learned slower than most ${noun}, but had more fun`,
      };
    }
    return {
      headline: `A SLOWER START THAN MOST ${noun.toUpperCase()} ${when.toUpperCase()}`,
      sentence: `I had a slower start than most ${noun} ${when}`,
    };
  }
  return {
    headline: `RIGHT ON THE TYPICAL PATH ${when.toUpperCase()}`,
    sentence: `I was right on the typical path for ${noun} ${when}`,
  };
}
