"use client";
import { Fragment, useMemo } from "react";
import { useWidth } from "./CurveChart";
import { timeScale, timeTicks, formatDays } from "@/lib/time";
import { pct } from "@/lib/hooks";
import { tierWord, COLORS } from "@/lib/words";
import type { LadderStat, MarkerWithStats, Placement } from "@/lib/types";

interface Props {
  markers: MarkerWithStats[];
  ladder: LadderStat[];
  maxDays: number;
  noun: string;
  mine?: Placement[] | null;
  activeId?: string | null;
  onHover?: (markerId: string | null, t: number | null) => void;
  onPick?: (markerId: string, t: number | null) => void;
  compact?: boolean;
  showProposed?: boolean;
}

const LEFT = 250;
const RIGHT = 150;

/**
 * The ladder: one row per marker, a time axis across the top. The red bar is where the middle half of people
 * got there; the dot is the typical moment; the figure at the right is how many of those far enough in have it.
 */
export default function LadderChart({ markers, ladder, maxDays, noun, mine = null, activeId = null, onHover, onPick, compact = false, showProposed = true }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const w = Math.max(300, width);
  const rowH = compact ? 30 : 38;
  const by = useMemo(() => new Map(ladder.map((l) => [l.marker_id, l])), [ladder]);
  const mineBy = useMemo(() => new Map((mine ?? []).map((p) => [p.marker_id, p.t_days])), [mine]);
  const rows = useMemo(() => markers.filter((m) => showProposed || m.adopted), [markers, showProposed]);
  const left = w < 640 ? 150 : LEFT;
  const right = w < 640 ? 70 : RIGHT;
  const x = useMemo(() => timeScale(maxDays, [left, w - right]), [maxDays, w, left, right]);
  const ticks = timeTicks(maxDays, (d) => x(d), w < 900 ? 64 : 90);

  // tier header rows in between
  const lines: ({ kind: "tier"; tier: number } | { kind: "row"; m: MarkerWithStats })[] = [];
  let lastTier = -1;
  for (const m of rows) {
    if (m.tier !== lastTier) {
      lines.push({ kind: "tier", tier: m.tier });
      lastTier = m.tier;
    }
    lines.push({ kind: "row", m });
  }
  const top = 30;
  const h = top + lines.length * rowH + 12;
  const n = noun || "people";

  if (!width) return <div ref={ref} className="relative w-full" style={{ height: h }} />;

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={w} height={h} className="block overflow-visible">
        {/* time axis across the top */}
        <line x1={left} x2={w - right} y1={top - 8} y2={top - 8} stroke="currentColor" strokeOpacity="0.18" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={top - 12} y2={top - 8} stroke="currentColor" strokeOpacity="0.3" />
            <line x1={x(t)} x2={x(t)} y1={top - 8} y2={h - 12} stroke="currentColor" strokeOpacity="0.05" />
            <text x={x(t)} y={top - 16} textAnchor="middle" fill="currentColor" fillOpacity="0.6" style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
              {formatDays(t, { short: w < 900 })}
            </text>
          </g>
        ))}
        {lines.map((ln, i) => {
          const y = top + i * rowH;
          if (ln.kind === "tier") {
            return (
              <g key={`t${ln.tier}`}>
                <line x1={0} x2={w} y1={y + rowH - 6} y2={y + rowH - 6} stroke="currentColor" strokeOpacity="0.18" />
                <text x={0} y={y + rowH - 12} fill="currentColor" fillOpacity="0.55" style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
                  {["0", "I", "II", "III", "IV"][ln.tier]} · {tierWord(ln.tier)}
                </text>
              </g>
            );
          }
          const m = ln.m;
          const st = by.get(m.id);
          const cy = y + rowH / 2;
          const my = mineBy.get(m.id);
          const active = activeId === m.id;
          const faded = !m.adopted;
          const label = m.label.length > (w < 640 ? 22 : 34) ? m.label.slice(0, w < 640 ? 20 : 32) + "…" : m.label;
          return (
            <Fragment key={m.id}>
              <g
                style={{ cursor: onPick ? "pointer" : "default" }}
                onPointerEnter={() => onHover?.(m.id, st?.median ?? null)}
                onPointerLeave={() => onHover?.(null, null)}
                onClick={() => onPick?.(m.id, st?.median ?? my ?? null)}
              >
                <rect x={0} y={y} width={w} height={rowH} fill={active ? "currentColor" : "transparent"} fillOpacity={active ? 0.05 : 0} />
                <line x1={0} x2={w} y1={y + rowH} y2={y + rowH} stroke="currentColor" strokeOpacity="0.07" />
                <text x={0} y={cy} dy="0.35em" fill="currentColor" fillOpacity={faded ? 0.45 : 1} style={{ fontSize: compact ? 13 : 15, fontFamily: "var(--font-display)", fontWeight: 700, letterSpacing: "-0.01em" }}>
                  {m.group ? "↳ " : ""}
                  {label}
                </text>
                {!m.counts && (
                  <text x={left - 10} y={cy} dy="0.35em" textAnchor="end" fill="currentColor" fillOpacity="0.4" style={{ fontSize: 9, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
                    flavour
                  </text>
                )}
                {/* the spread */}
                {st?.median != null ? (
                  <g>
                    <line x1={x(st.p25!)} x2={x(st.p75!)} y1={cy} y2={cy} stroke={COLORS.data} strokeOpacity="0.22" strokeWidth={compact ? 8 : 10} strokeLinecap="round" />
                    <line x1={x(st.p25!)} x2={x(st.p75!)} y1={cy} y2={cy} stroke={COLORS.data} strokeOpacity="0.9" strokeWidth={1.2} />
                    <circle cx={x(st.median)} cy={cy} r={compact ? 4 : 5} fill={COLORS.data} />
                  </g>
                ) : st?.times?.length ? (
                  st.times.map((t, k) => <circle key={k} cx={x(t)} cy={cy} r={3} fill={COLORS.data} fillOpacity={0.6} />)
                ) : (
                  <line x1={left} x2={left + 24} y1={cy} y2={cy} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 3" />
                )}
                {/* me */}
                {my != null && (
                  <g transform={`translate(${x(Math.min(my, maxDays))} ${cy}) rotate(45)`}>
                    <rect x={-5} y={-5} width={10} height={10} fill="#1a1814" stroke="#f1ece2" strokeWidth="1.5" />
                  </g>
                )}
                {/* right figure */}
                <text x={w} y={cy} dy="0.35em" textAnchor="end" fill="currentColor" fillOpacity="0.6" style={{ fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "var(--font-label)" }}>
                  {!m.adopted ? `proposed · ${m.placed}/3` : st?.share != null ? (w < 640 ? pct(st.share) : `${pct(st.share)} of ${n} that far in`) : st?.n ? `${st.n} ${st.n === 1 ? "person" : "people"}` : "nobody yet"}
                </text>
              </g>
            </Fragment>
          );
        })}
      </svg>
    </div>
  );
}
