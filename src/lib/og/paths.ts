import { area as d3area, line as d3line, curveMonotoneX, scaleLinear } from "d3";
import { timeScale } from "../time";
import type { CrowdPoint } from "../types";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** SVG path strings for a personal curve and the crowd curve inside a box. */
export function curvePaths(box: Box, maxDays: number, crowd: CrowdPoint[], mine?: { times: number[]; values: number[] } | null) {
  const x = timeScale(maxDays, [box.x, box.x + box.w]);
  const y = scaleLinear().domain([0, 100]).range([box.y + box.h, box.y]);
  const crowdLine = d3line<CrowdPoint>().x((p) => x(p.t)).y((p) => y(p.median)).curve(curveMonotoneX);
  const crowdBand = d3area<CrowdPoint>().x((p) => x(p.t)).y0((p) => y(p.p25)).y1((p) => y(p.p75)).curve(curveMonotoneX);
  const mineLine = d3line<[number, number]>().x((d) => x(d[0])).y((d) => y(d[1])).curve(curveMonotoneX);
  return {
    crowd: crowd.length > 1 ? crowdLine(crowd) ?? "" : "",
    band: crowd.length > 1 ? crowdBand(crowd) ?? "" : "",
    mine: mine && mine.times.length > 1 ? mineLine(mine.times.map((t, i) => [t, mine.values[i]] as [number, number])) ?? "" : "",
  };
}
