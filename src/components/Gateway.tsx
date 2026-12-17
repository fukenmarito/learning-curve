"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import Galaxy, { REGIONS, STATIONS } from "./Galaxy";
import { Arrow } from "./Icons";

/**
 * The front door. A tall page whose only content is the galaxy: scrolling flies you through it.
 * The headline, the caption and the door stay over the top the whole way.
 */
export default function Gateway() {
  const progressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [station, setStation] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      progressRef.current = p;
      const i = STATIONS.findIndex((s) => p < s.end);
      setStation(i < 0 ? STATIONS.length - 1 : i);
    };
    const onMove = (e: PointerEvent) => {
      mouseRef.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  const s = STATIONS[station];
  const region = s.region != null ? REGIONS[s.region] : null;

  return (
    <div style={{ height: "640vh" }}>
      <div className="fixed inset-0 overflow-hidden bg-bone">
        <div className="absolute inset-0">
          <Galaxy variant="gate" progressRef={progressRef} mouseRef={mouseRef} />
        </div>

        {/* top bar */}
        <div className="absolute inset-x-0 top-0 gutter h-16 flex items-center justify-between">
          <div className="heading text-[18px]">
            The Learning <span className="spectrum-text">Curve</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/about" className="label-md hover:opacity-60">What is this?</Link>
            <Link href="/exhibition" className="label-md hover:opacity-60 hidden sm:inline">Skip to the exhibition</Link>
          </div>
        </div>

        {/* headline, always there */}
        <div className="absolute left-0 top-[18vh] gutter max-w-[24ch] pointer-events-none">
          <div className="label text-ink-60 mb-4">An open, human experiment</div>
          <h1 className="display text-[clamp(40px,6.8vw,112px)]">
            What learning
            <br />
            really feels like.
          </h1>
        </div>

        {/* caption, bottom left */}
        <div className="absolute left-0 bottom-0 gutter pb-8 max-w-[44ch] pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div key={station} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.7, ease: "easeOut" }}>
              <div className="flex items-center gap-3 mb-2">
                {region ? <span className="inline-block w-3 h-3 rounded-full" style={{ background: region.colors[0] }} /> : <span className="inline-block w-3 h-3 rounded-full spectrum-bg" />}
                <span className="label-md">{s.word}</span>
                <span className="label text-ink-40">· {station + 1} / {STATIONS.length}</span>
              </div>
              <p className="text-[16px] text-ink-60 leading-snug">{s.line}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* the door, bottom right, always there */}
        <div className="absolute right-0 bottom-0 gutter pb-8 flex items-end gap-8">
          <Link href="/exhibition" className="btn text-[17px] !px-6 !py-4 group">
            Enter the exhibition
            <Arrow className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* scroll hint */}
        <motion.div className="absolute left-1/2 -translate-x-1/2 bottom-8 label text-ink-60 pointer-events-none hidden md:flex items-center gap-2" animate={{ opacity: station === 0 ? 1 : 0 }} transition={{ duration: 0.6 }}>
          Scroll to fly <span className="inline-block animate-bounce">↓</span>
        </motion.div>

        {/* progress rail */}
        <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden md:flex flex-col gap-3 pointer-events-none">
          {STATIONS.map((_, i) => (
            <span key={i} className="block w-[2px] h-6 transition-colors duration-500" style={{ background: i <= station ? "#1a1814" : "rgba(26,24,20,0.15)" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
