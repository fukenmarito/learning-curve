import Link from "next/link";
import ParticleField from "@/components/ParticleField";
import SearchBox from "@/components/SearchBox";
import TopicIndex from "@/components/TopicIndex";
import Rise from "@/components/Rise";
import { Compass, Pencil, People, Arrow } from "@/components/Icons";
import { getDB } from "@/lib/db";
import { cached } from "@/lib/cache";

export const dynamic = "force-dynamic";
export const metadata = { title: "The exhibition" };

export default async function Exhibition() {
  const db = await getDB();
  const topics = await cached("topics:list", 30_000, () => db.listTopics());
  const curves = topics.map((t) => t.sparkline).filter((s): s is number[] => !!s && s.length > 1);
  const people = topics.reduce((n, t) => n + t.count, 0);

  return (
    <div>
      <section className="relative min-h-[72vh] -mt-16 pt-16 flex flex-col">
        <div className="absolute inset-0 opacity-80">
          <ParticleField curves={curves.length ? curves : undefined} density={0.8} />
        </div>
        <div className="relative flex-1 flex flex-col justify-end gutter pb-10 gap-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="display text-[clamp(56px,9vw,140px)]">
              Learn
              <br />
              From
              <br />
              Everyone
            </h1>
            <div className="label text-ink-60 max-w-[30ch] leading-relaxed pb-3">
              {topics.length} exhibits · {people} {people === 1 ? "person" : "people"} have drawn how it really went.
              <br />
              Every curve is a room. Every story is someone who was there.
            </div>
          </div>
          <div className="max-w-5xl">
            <div className="label text-ink-60 mb-3">Search the exhibition</div>
            <SearchBox />
          </div>
        </div>
      </section>

      <section className="gutter mt-24">
        <Rise>
          <div className="label text-ink-60 mb-3">How a room works</div>
          <h2 className="heading text-[clamp(28px,4vw,56px)] max-w-[20ch] mb-12">
            People draw how it really went.
            <br />
            Together, that&apos;s the map.
          </h2>
        </Rise>
        <div className="grid sm:grid-cols-3 gap-x-10 gap-y-10">
          {[
            { n: "01", Icon: Compass, h: "Pick a room", p: "Surfing, cooking, a new country. Anything people learn or go through. If it isn't here yet, open a new one." },
            { n: "02", Icon: Pencil, h: "Draw your two curves", p: "How good you got, and how it felt, from the first day until now. No account, no numbers, just a line." },
            { n: "03", Icon: People, h: "Meet the people on the wall", p: "Drag along the typical path to read what people were going through at each point, and find them." },
          ].map(({ n, Icon, h, p }, i) => (
            <Rise key={n} delay={i * 120}>
              <div className="hair-t pt-5">
                <div className="flex items-center justify-between mb-6">
                  <div className="num text-[12px] text-ink-60">{n}</div>
                  <Icon className="text-ink-60" />
                </div>
                <h3 className="heading text-[22px] mb-3">{h}</h3>
                <p className="text-[16px] text-ink-60 max-w-[34ch]">{p}</p>
              </div>
            </Rise>
          ))}
        </div>
      </section>

      <section id="curves" className="gutter mt-28 scroll-mt-20">
        <Rise>
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="label text-ink-60 mb-3">The exhibition</div>
              <h2 className="heading text-[clamp(28px,4vw,56px)]">Curves on the wall</h2>
            </div>
            <Link href="/new" className="arrow-link hidden sm:inline-flex items-center gap-1">Open a new room <Arrow size={14} /></Link>
          </div>
        </Rise>
        <TopicIndex topics={topics} />
        <div className="mt-6 sm:hidden">
          <Link href="/new" className="arrow-link">Open a new room →</Link>
        </div>
      </section>
    </div>
  );
}
