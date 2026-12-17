"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Galaxy, { type Cluster, type GalaxyHandle, type Projected } from "./Galaxy";
import { peopleLine, tintFor } from "@/lib/words";
import type { TopicWithStats } from "@/lib/types";

/**
 * The exhibition seen from outside: the same galaxy as the front door, slowly turning, with every room as a
 * bright knot in it. Hover a knot for what the room knows; click to fly in.
 */
export default function ExhibitionGalaxy({ topics }: { topics: TopicWithStats[] }) {
  const router = useRouter();
  const mouseRef = useRef({ x: 0, y: 0 });
  const handleRef = useRef<GalaxyHandle | null>(null);
  const labels = useRef(new Map<string, HTMLButtonElement>());
  const [hover, setHover] = useState<string | null>(null);
  const [flying, setFlying] = useState<string | null>(null);
  const clusters: Cluster[] = topics.map((t) => ({ id: t.slug, label: t.name, tint: t.mood != null ? tintFor(t.mood) : null, weight: t.count }));

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseRef.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // labels follow their knots without going through React state
  const onProject = useCallback((pts: Projected[]) => {
    for (const p of pts) {
      const el = labels.current.get(p.id);
      if (!el) continue;
      const scale = 1.08 - p.depth * 0.45;
      el.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      el.style.opacity = p.visible ? "1" : "0";
      el.style.pointerEvents = p.visible ? "auto" : "none";
      el.style.zIndex = String(Math.round((1 - p.depth) * 100));
    }
  }, []);

  async function enter(slug: string) {
    if (flying) return;
    setFlying(slug);
    setHover(null);
    await handleRef.current?.flyTo(slug);
    router.push(`/curve/${slug}`);
  }

  const flyingTopic = topics.find((t) => t.slug === flying);

  return (
    <div className="absolute inset-0">
      <Galaxy variant="orbit" mouseRef={mouseRef} clusters={clusters} onProject={onProject} handleRef={handleRef} />
      {topics.map((t) => {
        const on = hover === t.slug;
        return (
          <button
            key={t.slug}
            ref={(el) => {
              if (el) labels.current.set(t.slug, el);
              else labels.current.delete(t.slug);
            }}
            className="absolute left-0 top-0 text-left will-change-transform transition-opacity duration-500"
            style={{ opacity: 0, transformOrigin: "center" }}
            onPointerEnter={() => setHover(t.slug)}
            onPointerLeave={() => setHover((h) => (h === t.slug ? null : h))}
            onFocus={() => setHover(t.slug)}
            onBlur={() => setHover(null)}
            onClick={() => enter(t.slug)}
            aria-label={`Enter ${t.name}`}
          >
            <span className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full border border-ink" style={{ background: t.mood != null ? tintFor(t.mood) : "transparent" }} />
              <span className={`heading text-[clamp(18px,2.2vw,30px)] whitespace-nowrap transition-all ${on ? "underline underline-offset-4" : ""} ${flying && flying !== t.slug ? "opacity-20" : ""}`}>{t.name}</span>
            </span>
            <AnimatePresence>
              {on && !flying && (
                <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="block mt-2 card bg-bone/85 backdrop-blur-sm p-3 w-[260px] whitespace-normal">
                  <span className="label text-ink-60 block mb-1">{peopleLine(t.count)}{t.markers ? ` · ${t.markers} markers` : ""}</span>
                  <span className="text-[14px] leading-snug block">{t.hook ?? t.description ?? "Nobody is on this ladder yet."}</span>
                  <span className="label block mt-2">Fly in →</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        );
      })}
      <AnimatePresence>
        {flyingTopic && (
          <motion.div key="flying" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-x-0 bottom-28 text-center pointer-events-none">
            <div className="label-md">Entering</div>
            <div className="display text-[clamp(36px,6vw,88px)]">{flyingTopic.name}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
