"use client";
import Link from "next/link";
import { Arrow, Compass, Eye, People, Spark, Pencil, Frame, Ladder } from "./Icons";
import type { Seed } from "@/lib/hooks";

const ICON: Record<Seed["kind"], typeof Spark> = { wall: Frame, low: Eye, fun: Spark, people: People, story: People, compare: Compass, related: Compass, draw: Pencil, marker: Ladder };

/** Little doors into the rest of the room: where to look next. */
export default function Seeds({ seeds, onJump }: { seeds: Seed[]; onJump: (t: number) => void }) {
  if (!seeds.length) return null;
  return (
    <section className="mt-14">
      <div className="flex items-baseline justify-between mb-4">
        <div className="label text-ink-60">Rabbit holes</div>
        <div className="label text-ink-40 hidden sm:block">Follow one. Then another.</div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 hair-t hair-l">
        {seeds.map((s, i) => {
          const Icon = ICON[s.kind];
          const inner = (
            <>
              <div className="flex items-center justify-between mb-5">
                <Icon className="text-ink-60 group-hover:text-ink transition-colors" />
                <span className="num text-[11px] text-ink-40">0{i + 1}</span>
              </div>
              <div className="heading text-[20px] leading-tight mb-2">{s.title}</div>
              <p className="text-[15px] text-ink-60 leading-snug mb-5">{s.text}</p>
              <span className="label inline-flex items-center gap-1 text-ink group-hover:gap-2 transition-all">
                {s.t != null ? "Go there" : s.kind === "people" ? "Visit" : "Open"} <Arrow size={13} />
              </span>
            </>
          );
          const cls = "group text-left p-5 hair-b hair-r hover:bg-faint transition-colors flex flex-col";
          return s.t != null ? (
            <button key={i} className={cls} onClick={() => onJump(s.t!)}>{inner}</button>
          ) : (
            <Link key={i} href={s.href} className={cls}>{inner}</Link>
          );
        })}
      </div>
    </section>
  );
}
