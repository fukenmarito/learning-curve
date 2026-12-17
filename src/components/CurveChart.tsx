"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { area as d3area, line as d3line, curveMonotoneX, scaleLinear } from "d3";
import { motion } from "framer-motion";
import { timeScale, timeTicks, formatDays } from "@/lib/time";
import { interp } from "@/lib/smoothing";
import type { CrowdPoint } from "@/lib/types";

export interface Layer {
  id: string;
  points: CrowdPoint[];
  color: string;
  label: string;
  band?: boolean;
  count?: number;
  dashed?: boolean;
}

export interface Props {
  layers: Layer[];
  individuals?: { times: number[]; values: number[]; color?: string }[];
  you?: { times: number[]; values: number[]; color?: string; label?: string } | null;
  maxDays: number;
  yWords: string[];
  storyTimes?: number[];
  /** Stories pinned on the line itself, at the moment they're about. */
  pins?: { id: string; t: number }[];
  onPin?: (id: string, t: number) => void;
  scrubT?: number | null;
  onScrub?: (t: number | null) => void;
  height?: number;
  animate?: boolean;
  showLegend?: boolean;
  emptyNote?: string | null;
}

export const MARGIN = { top: 18, right: 20, bottom: 34, left: 104 };

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function valueAt(points: CrowdPoint[], t: number): number | null {
  if (!points.length) return null;
  return interp(points.map((p) => p.t), points.map((p) => p.median), t);
}

export default function CurveChart({
  layers,
  individuals = [],
  you = null,
  maxDays,
  yWords,
  storyTimes = [],
  pins = [],
  onPin,
  scrubT = null,
  onScrub,
  height = 440,
  animate = true,
  showLegend = true,
  emptyNote = null,
}: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const w = Math.max(320, width);
  const h = height;
  const x = useMemo(() => timeScale(maxDays, [MARGIN.left, w - MARGIN.right]), [maxDays, w]);
  const y = useMemo(() => scaleLinear().domain([0, 100]).range([h - MARGIN.bottom, MARGIN.top]), [h]);

  const line = useMemo(
    () =>
      d3line<CrowdPoint>()
        .x((p) => x(p.t))
        .y((p) => y(p.median))
        .curve(curveMonotoneX),
    [x, y],
  );
  const band = useMemo(
    () =>
      d3area<CrowdPoint>()
        .x((p) => x(p.t))
        .y0((p) => y(p.p25))
        .y1((p) => y(p.p75))
        .curve(curveMonotoneX),
    [x, y],
  );
  const simple = useMemo(
    () =>
      d3line<[number, number]>()
        .x((d) => x(d[0]))
        .y((d) => y(d[1]))
        .curve(curveMonotoneX),
    [x, y],
  );

  const ticks = timeTicks(maxDays, (d) => x(d));
  const innerW = w - MARGIN.left - MARGIN.right;

  function handle(e: React.PointerEvent<SVGRectElement>) {
    if (!onScrub) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left + MARGIN.left;
    const t = Math.max(0, Math.min(maxDays, x.invert(px)));
    onScrub(t);
  }

  const dataKey = layers.map((l) => l.id + l.points.length).join("|") + maxDays;

  // render the chart only once the container is measured: no server/client size mismatch, no jump
  if (!width) return <div ref={ref} className="relative w-full" style={{ height: h }} />;

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={w} height={h} className="block overflow-visible">
        <defs>
          {layers.map((l) => (
            <linearGradient key={l.id} id={`fade-${l.id}`} gradientUnits="userSpaceOnUse" x1={MARGIN.left} x2={w - MARGIN.right} y1="0" y2="0">
              {l.points.map((p, i) => (
                <stop key={i} offset={Number(((x(p.t) - MARGIN.left) / innerW).toFixed(4))} stopColor={l.color} stopOpacity={Math.max(0.25, Math.min(1, (p.n - 5) / 20 + 0.4))} />
              ))}
              {!l.points.length && <stop offset="0" stopColor={l.color} />}
            </linearGradient>
          ))}
        </defs>

        {/* y axis words */}
        {yWords.map((word, i) => {
          const yy = y((i / (yWords.length - 1)) * 100);
          return (
            <g key={word}>
              <line x1={MARGIN.left - 6} x2={MARGIN.left} y1={yy} y2={yy} stroke="currentColor" strokeOpacity="0.3" />
              <text x={MARGIN.left - 12} y={yy} dy="0.35em" textAnchor="end" className="label" fill="currentColor" fillOpacity="0.6" style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
                {word}
              </text>
            </g>
          );
        })}
        {/* axes */}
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
        {/* story markers on the axis */}
        {storyTimes.map((t, i) => (
          <circle key={i} cx={x(Math.min(t, maxDays))} cy={h - MARGIN.bottom} r={2.2} fill="currentColor" fillOpacity="0.35" />
        ))}

        {/* individuals (early days) */}
        {individuals.map((c, i) => (
          <path key={i} d={simple(c.times.map((t, j) => [t, c.values[j]] as [number, number])) ?? ""} fill="none" stroke={c.color ?? "currentColor"} strokeOpacity="0.28" strokeWidth="1.2" />
        ))}

        {/* crowd layers */}
        {layers.map((l) => (
          <g key={l.id + dataKey}>
            {l.band && l.points.length > 1 && (
              <motion.path d={band(l.points) ?? ""} fill={l.color} initial={{ opacity: 0 }} animate={{ opacity: 0.12 }} transition={{ duration: 1.2, delay: 0.6 }} />
            )}
            {l.points.length > 1 && (
              <motion.path
                d={line(l.points) ?? ""}
                fill="none"
                stroke={`url(#fade-${l.id})`}
                strokeWidth={l.dashed ? 1.6 : 2.2}
                strokeDasharray={l.dashed ? "1 5" : undefined}
                strokeLinecap="round"
                initial={animate ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.6, ease: [0.4, 0, 0.2, 1] }}
              />
            )}
          </g>
        ))}

        {/* your curve */}
        {you && you.times.length > 1 && (
          <motion.path
            d={simple(you.times.map((t, j) => [t, you.values[j]] as [number, number])) ?? ""}
            fill="none"
            stroke={you.color ?? "#1a1814"}
            strokeWidth={2.4}
            strokeLinecap="round"
            initial={animate ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
        )}

        {/* stories pinned on the line */}
        {pins.map((p) => {
          const l = layers[0];
          const v = l ? valueAt(l.points, Math.min(p.t, maxDays)) : null;
          const yy = v == null ? h - MARGIN.bottom - 10 : y(v);
          return (
            <g key={p.id} transform={`translate(${x(Math.min(p.t, maxDays))} ${yy})`} style={{ cursor: onPin ? "pointer" : "default" }} onClick={() => onPin?.(p.id, p.t)}>
              <circle r={8} fill="transparent" />
              <circle r={3.6} fill="#1a1814" stroke="#f1ece2" strokeWidth="1.5" />
            </g>
          );
        })}

        {/* scrub cursor */}
        {scrubT != null && (
          <g>
            <line x1={x(scrubT)} x2={x(scrubT)} y1={MARGIN.top} y2={h - MARGIN.bottom} stroke="currentColor" strokeOpacity="0.5" />
            {layers.map((l) => {
              const v = valueAt(l.points, scrubT);
              if (v == null) return null;
              return <circle key={l.id} cx={x(scrubT)} cy={y(v)} r={4} fill="currentColor" />;
            })}
            {you && (() => {
              const v = interp(you.times, you.values, scrubT);
              return v == null ? null : <circle cx={x(scrubT)} cy={y(v)} r={4} fill={you.color ?? "#1a1814"} stroke="#f1ece2" strokeWidth="1.5" />;
            })()}
          </g>
        )}

        {onScrub && (
          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={innerW}
            height={h - MARGIN.top - MARGIN.bottom}
            fill="transparent"
            style={{ cursor: "crosshair", touchAction: "none" }}
            onPointerMove={handle}
            onPointerDown={handle}
            onPointerLeave={() => onScrub(null)}
          />
        )}
      </svg>

      {emptyNote && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="card px-5 py-3 text-[15px] max-w-[36ch] text-center">{emptyNote}</div>
        </div>
      )}

      {showLegend && (layers.length > 1 || you) && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 pl-[104px]">
          {layers.map((l) => (
            <span key={l.id} className="label text-ink-60 flex items-center gap-2">
              <span className="inline-block w-5 h-[2px]" style={{ background: l.color, opacity: l.dashed ? 0.5 : 1 }} />
              {l.label}
              {l.count != null && <span className="num">({l.count})</span>}
            </span>
          ))}
          {you && (
            <span className="label flex items-center gap-2">
              <span className="inline-block w-5 h-[2px]" style={{ background: you.color ?? "#1a1814" }} />
              {you.label ?? "You"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
