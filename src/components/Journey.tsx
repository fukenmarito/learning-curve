"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import Galaxy, { type Tint } from "./Galaxy";
import { valueAt } from "./CurveChart";
import { Pause, Walk } from "./Icons";
import { markerLine } from "@/lib/hooks";
import { readoutTime } from "@/lib/time";
import { hexToRgb, peopleLine, tierWord, tintFor } from "@/lib/words";
import type { CrowdCurve, LadderStat, MarkerWithStats, Story, Topic } from "@/lib/types";

export interface Station {
  marker: MarkerWithStats;
  stat: LadderStat;
  feeling: number | null;
  story: Story | null;
}

interface Props {
  topic: Topic;
  noun: string;
  crowd: CrowdCurve;
  markers: MarkerWithStats[];
  stories: Story[];
  hasSeed: boolean;
  scrubT: number | null;
  onStation: (t: number | null, markerId: string | null) => void;
}

const STEP_MS = 4600;

/** Which stations the room has: every adopted marker that counts and that enough people have reached, in order. */
export function stations(crowd: CrowdCurve, markers: MarkerWithStats[], stories: Story[]): Station[] {
  const by = new Map(crowd.ladder.map((l) => [l.marker_id, l]));
  return markers
    .filter((m) => m.adopted && m.counts)
    .map((m) => ({ marker: m, stat: by.get(m.id) }))
    .filter((x): x is { marker: MarkerWithStats; stat: LadderStat } => !!x.stat && x.stat.median != null)
    .sort((a, b) => a.stat.median! - b.stat.median!)
    .map(({ marker, stat }) => {
      const t = stat.median!;
      const tagged = stories.filter((s) => s.marker_id === marker.id).sort((a, b) => b.likes_count - a.likes_count)[0];
      const near = stories
        .filter((s) => !s.parent_id)
        .map((s) => ({ s, d: Math.abs(Math.log1p(s.t_days / 30) - Math.log1p(t / 30)) }))
        .filter((x) => x.d < 0.45)
        .sort((a, b) => a.d - b.d || b.s.likes_count - a.s.likes_count)[0]?.s;
      return { marker, stat, feeling: valueAt(crowd.feeling, t), story: tagged ?? near ?? null };
    });
}

/**
 * The top of a room: the galaxy as a backdrop, tinted by what people felt, and a walk from marker to marker
 * with the story someone told at each one. The chart below follows along.
 */
export default function Journey({ topic, noun, crowd, markers, stories, hasSeed, scrubT, onStation }: Props) {
  const progressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const tintRef = useRef<Tint>({ color: [1, 1, 1], k: 0 });
  const list = useMemo(() => stations(crowd, markers, stories), [crowd, markers, stories]);
  const [idx, setIdx] = useState<number | null>(null);
  const [walking, setWalking] = useState(false);
  const n = list.length;

  // the tint follows wherever the chart is scrubbed, station or not
  useEffect(() => {
    const t = idx != null ? list[idx].stat.median! : scrubT;
    const f = t != null ? valueAt(crowd.feeling, t) : null;
    if (f == null) {
      tintRef.current = { color: [1, 1, 1], k: 0 };
      return;
    }
    const [r, g, b] = hexToRgb(tintFor(f));
    tintRef.current = { color: [r / 255, g / 255, b / 255], k: 0.6 };
  }, [idx, scrubT, list, crowd.feeling]);

  useEffect(() => {
    progressRef.current = idx == null || n < 2 ? 0 : idx / (n - 1);
  }, [idx, n]);

  useEffect(() => {
    if (!walking) return;
    const id = setInterval(() => {
      setIdx((i) => {
        const next = (i ?? -1) + 1;
        if (next >= n) {
          setWalking(false);
          return i;
        }
        return next;
      });
    }, STEP_MS);
    return () => clearInterval(id);
  }, [walking, n]);

  useEffect(() => {
    if (idx == null) onStation(null, null);
    else onStation(list[idx].stat.median!, list[idx].marker.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseRef.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const st = idx != null ? list[idx] : null;

  return (
    <section className="relative -mt-16 pt-16 min-h-[86vh] flex flex-col overflow-hidden">
      <div className="absolute inset-0">
        <Galaxy variant="dust" progressRef={progressRef} mouseRef={mouseRef} tintRef={tintRef} alpha={0.75} />
      </div>
      {/* a soft fade so the room's text sits on paper */}
      <div className="absolute inset-x-0 bottom-0 h-40 pointer-events-none" style={{ background: "linear-gradient(to bottom, rgba(241,236,226,0), #f1ece2)" }} />

      <div className="relative flex-1 flex flex-col justify-between gutter pb-8 pt-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-[26ch]">
            <div className="label text-ink-60 mb-3">
              {topic.category ? `${topic.category} · ` : ""}
              {peopleLine(crowd.count)}
              {hasSeed && " · sample data"}
            </div>
            <h1 className="display text-[clamp(48px,8vw,128px)]">{topic.name}</h1>
            <div className="spectrum-rule mt-4" />
            {topic.description && <p className="text-ink-60 mt-4 max-w-[44ch]">{topic.description}</p>}
          </div>
          <div className="flex items-center gap-3">
            <Link href={`/curve/${topic.slug}/draw`} className="btn">Place yourself →</Link>
          </div>
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_auto] gap-6 items-end mt-16">
          <div className="min-h-[150px]">
            <AnimatePresence mode="wait">
              {st ? (
                <motion.div key={st.marker.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.6, ease: "easeOut" }} className="max-w-[60ch]">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="inline-block w-3 h-3 rounded-full" style={{ background: st.feeling != null ? tintFor(st.feeling) : "#1a1814" }} />
                    <span className="label-md">{tierWord(st.marker.tier)}</span>
                    <span className="label text-ink-40">· {idx! + 1} / {n}</span>
                  </div>
                  <div className="heading text-[clamp(26px,3.4vw,44px)] mb-2">{st.marker.label}</div>
                  <p className="text-[16px] text-ink-60 leading-snug">{markerLine(st.marker, st.stat, noun)}</p>
                  {st.story ? (
                    <blockquote className="mt-4 pl-4 border-l border-ink/40 max-w-[52ch]">
                      <p className="text-[16px] leading-snug">“{st.story.text.length > 190 ? st.story.text.slice(0, 188) + "…" : st.story.text}”</p>
                      <footer className="label text-ink-60 mt-2">
                        {st.story.author ? <Link href={`/u/${st.story.author.username}`} className="text-ink hover:underline">{st.story.author.display_name}</Link> : "Someone"} · {readoutTime(st.story.t_days)}
                      </footer>
                    </blockquote>
                  ) : (
                    <p className="label text-ink-40 mt-4">Nobody has told the story of this one yet.</p>
                  )}
                </motion.div>
              ) : (
                <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="max-w-[48ch]">
                  <div className="label-md mb-2">{n ? "The path" : "Early days"}</div>
                  <p className="text-[16px] text-ink-60 leading-snug">
                    {n
                      ? `${n} markers, from the first steps to the ones most ${noun} never reach. Walk it, and the room tells you what people were going through at each one.`
                      : crowd.count === 0
                        ? "Nobody is on this ladder yet. The first places come from people like you."
                        : `Only ${crowd.count} ${crowd.count === 1 ? "person is" : "people are"} on this ladder. The path shows once five have placed a marker.`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {n > 0 && (
            <div className="flex flex-col items-end gap-4">
              <button className="btn btn-outline bg-bone/70 backdrop-blur-sm" onClick={() => { if (walking) setWalking(false); else { setIdx(idx == null || idx >= n - 1 ? 0 : idx); setWalking(true); } }}>
                {walking ? <Pause size={16} /> : <Walk size={16} />}
                {walking ? "Pause" : idx == null ? "Walk the path" : idx >= n - 1 ? "Walk it again" : "Keep walking"}
              </button>
              <div className="flex items-end gap-1.5" role="tablist" aria-label="Markers">
                {list.map((s, i) => (
                  <button key={s.marker.id} role="tab" aria-selected={i === idx} title={s.marker.label} className="w-[14px] h-6 flex items-end justify-center group" onClick={() => { setWalking(false); setIdx(i === idx ? null : i); }}>
                    <span className="block w-[2px] transition-all duration-500" style={{ height: i === idx ? 24 : 10 + s.marker.tier * 2.5, background: idx != null && i <= idx ? "#1a1814" : "rgba(26,24,20,0.25)" }} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
