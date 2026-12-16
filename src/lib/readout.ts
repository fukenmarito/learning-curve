import { interp } from "./smoothing";
import { YEAR, MONTH } from "./time";
import type { CrowdCurve, CrowdPoint } from "./types";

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

/** Plain-words comparison of a person's curve against the crowd. */
export function compareReadout(
  mine: { times: number[]; skill: number[]; feeling: number[]; duration_days: number },
  crowd: CrowdCurve,
  peopleNoun: string,
): Readout {
  const noun = peopleNoun || "people on this curve";
  if (!crowd.skill.length) {
    return {
      headline: `YOU'RE ONE OF THE FIRST TO DRAW THIS ONE`,
      sentence: `I was one of the first to draw this curve`,
    };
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
