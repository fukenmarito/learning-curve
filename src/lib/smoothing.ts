/** Small moving average that keeps the ends in place. */
export function movingAverage(values: (number | null)[], window = 3): (number | null)[] {
  const half = Math.floor(window / 2);
  return values.map((v, i) => {
    if (v == null) return null;
    let sum = 0;
    let n = 0;
    for (let j = i - half; j <= i + half; j++) {
      const w = values[j];
      if (w == null || j < 0 || j >= values.length) continue;
      sum += w;
      n++;
    }
    return n ? sum / n : v;
  });
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

/** Linear interpolation of y at x on a sorted (xs, ys) polyline. */
export function interp(xs: number[], ys: number[], x: number): number | null {
  if (!xs.length) return null;
  if (x < xs[0] || x > xs[xs.length - 1]) return null;
  let lo = 0;
  let hi = xs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  if (xs[hi] === xs[lo]) return ys[lo];
  const t = (x - xs[lo]) / (xs[hi] - xs[lo]);
  return ys[lo] + t * (ys[hi] - ys[lo]);
}
