"use client";
import { useMemo, useRef } from "react";
import { line as d3line, curveMonotoneX, scaleLinear } from "d3";
import { MARGIN, useWidth } from "./CurveChart";
import { movingAverage, clamp } from "@/lib/smoothing";
import { timeScale, timeTicks, formatDays } from "@/lib/time";

/** Days for each drawing column, spaced evenly on the stretched time scale. */
export function columnDays(maxDays: number, n: number): number[] {
  const x = timeScale(maxDays, [0, 1]);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? maxDays : Math.round(x.invert(i / (n - 1)))));
}

export function smooth(values: (number | null)[]): (number | null)[] {
  return movingAverage(values, 3);
}

interface Props {
  maxDays: number;
  values: (number | null)[];
  onChange: (v: (number | null)[]) => void;
  yWords: string[];
  color: string;
  startValue: number;
  reference?: { values: (number | null)[]; color: string } | null;
  /** Your own markers, as landmarks on the timeline: the dip lands on a real day. */
  marks?: { t: number; label: string }[];
  height?: number;
}

export default function DrawCanvas({ maxDays, values, onChange, yWords, color, startValue, reference = null, marks = [], height = 440 }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const w = Math.max(320, width);
  const h = height;
  const n = values.length;
  const x = useMemo(() => timeScale(maxDays, [MARGIN.left, w - MARGIN.right]), [maxDays, w]);
  const y = useMemo(() => scaleLinear().domain([0, 100]).range([h - MARGIN.bottom, MARGIN.top]), [h]);
  const innerW = w - MARGIN.left - MARGIN.right;
  const colX = (i: number) => MARGIN.left + (i / (n - 1)) * innerW;
  const lastCol = useRef<number | null>(null);
  const dragging = useRef(false);

  const gen = useMemo(
    () =>
      d3line<[number, number]>()
        .x((d) => colX(d[0]))
        .y((d) => y(d[1]))
        .curve(curveMonotoneX),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [w, y, n],
  );

  function toPath(vals: (number | null)[]) {
    const pts: [number, number][] = [];
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (v == null) break;
      pts.push([i, v]);
    }
    return pts.length > 1 ? gen(pts) ?? "" : "";
  }

  function apply(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top + MARGIN.top;
    const j = clamp(Math.round((px / innerW) * (n - 1)), 0, n - 1);
    const v = clamp(y.invert(py), 0, 100);
    const next = values.slice();
    const from = lastCol.current;
    if (from == null) {
      // first touch: fill from the last drawn column (or the start) to here
      let last = -1;
      for (let i = 0; i < n; i++) if (next[i] != null) last = i;
      if (last < 0 || last >= j) {
        for (let i = 0; i <= j; i++) if (next[i] == null || i === j) next[i] = next[i] ?? v;
        next[j] = v;
      } else {
        const a = next[last] as number;
        for (let i = last + 1; i <= j; i++) next[i] = a + ((v - a) * (i - last)) / (j - last);
      }
    } else if (j !== from) {
      const a = next[from] ?? v;
      const dir = j > from ? 1 : -1;
      for (let i = from + dir; dir > 0 ? i <= j : i >= j; i += dir) next[i] = a + ((v - a) * (i - from)) / (j - from);
    } else {
      next[j] = v;
    }
    // columns after the furthest point we have ever reached stay empty: the line only moves forward
    lastCol.current = j;
    onChange(next);
  }

  const smoothed = smooth(values);
  const empty = values.every((v) => v == null);
  const startY = y(startValue);
  const ticks = timeTicks(maxDays, (d) => x(d));

  if (!width) return <div ref={ref} className="relative w-full" style={{ height: h }} />;

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={w} height={h} className="block overflow-visible">
        {yWords.map((word, i) => {
          const yy = y((i / (yWords.length - 1)) * 100);
          return (
            <g key={word}>
              <line x1={MARGIN.left - 6} x2={MARGIN.left} y1={yy} y2={yy} stroke="currentColor" strokeOpacity="0.3" />
              <line x1={MARGIN.left} x2={w - MARGIN.right} y1={yy} y2={yy} stroke="currentColor" strokeOpacity="0.05" />
              <text x={MARGIN.left - 12} y={yy} dy="0.35em" textAnchor="end" fill="currentColor" fillOpacity="0.6" style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
                {word}
              </text>
            </g>
          );
        })}
        <line x1={MARGIN.left} x2={MARGIN.left} y1={MARGIN.top} y2={h - MARGIN.bottom} stroke="currentColor" strokeOpacity="0.18" />
        <line x1={MARGIN.left} x2={w - MARGIN.right} y1={h - MARGIN.bottom} y2={h - MARGIN.bottom} stroke="currentColor" strokeOpacity="0.18" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={h - MARGIN.bottom} y2={h - MARGIN.bottom + 6} stroke="currentColor" strokeOpacity="0.3" />
            <text x={x(t)} y={h - MARGIN.bottom + 20} textAnchor="middle" fill="currentColor" fillOpacity="0.6" style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
              {formatDays(t)}
            </text>
          </g>
        ))}

        {marks.map((m, i) => {
          const xx = x(Math.min(m.t, maxDays));
          const up = i % 2 === 0;
          return (
            <g key={i}>
              <line x1={xx} x2={xx} y1={MARGIN.top} y2={h - MARGIN.bottom} stroke="currentColor" strokeOpacity="0.14" strokeDasharray="2 4" />
              <text x={xx} y={up ? MARGIN.top - 6 : MARGIN.top + 10} textAnchor="middle" fill="currentColor" fillOpacity="0.55" style={{ fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
                {m.label.length > 22 ? m.label.slice(0, 20) + "…" : m.label}
              </text>
            </g>
          );
        })}
        {reference && <path d={toPath(smooth(reference.values))} fill="none" stroke={reference.color} strokeOpacity="0.25" strokeWidth="2" strokeDasharray="4 4" />}

        <path d={toPath(smoothed)} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

        {empty && (
          <g>
            <circle cx={MARGIN.left} cy={startY} r="6" fill={color} className="pulse" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
            <text x={MARGIN.left + 18} y={startY} dy="0.35em" fill="currentColor" fillOpacity="0.7" style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
              Drag to draw →
            </text>
          </g>
        )}
        {!empty && (() => {
          let last = -1;
          for (let i = 0; i < n; i++) if (smoothed[i] != null) last = i;
          return last >= 0 ? <circle cx={colX(last)} cy={y(smoothed[last] as number)} r="5" fill={color} /> : null;
        })()}

        <rect
          x={MARGIN.left}
          y={MARGIN.top}
          width={innerW}
          height={h - MARGIN.top - MARGIN.bottom}
          fill="transparent"
          style={{ cursor: "crosshair", touchAction: "none" }}
          onPointerDown={(e) => {
            dragging.current = true;
            lastCol.current = null;
            e.currentTarget.setPointerCapture(e.pointerId);
            apply(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) apply(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
            lastCol.current = null;
          }}
          onPointerCancel={() => {
            dragging.current = false;
            lastCol.current = null;
          }}
        />
      </svg>
    </div>
  );
}
