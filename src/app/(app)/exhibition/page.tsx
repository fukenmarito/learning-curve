import Link from "next/link";
import ExhibitionGalaxy from "@/components/ExhibitionGalaxy";
import SearchBox from "@/components/SearchBox";
import TopicIndex from "@/components/TopicIndex";
import Rise from "@/components/Rise";
import { Compass, Ladder, People, Pencil, Arrow } from "@/components/Icons";
import { getDB } from "@/lib/db";
import { cached } from "@/lib/cache";

export const dynamic = "force-dynamic";
export const metadata = { title: "The exhibition" };

export default async function Exhibition() {
  const db = await getDB();
  const topics = await cached("topics:list", 30_000, () => db.listTopics());
  const people = topics.reduce((n, t) => n + t.count, 0);

  return (
    <div>
      <section className="relative min-h-[100vh] -mt-16 flex flex-col overflow-hidden">
        <ExhibitionGalaxy topics={topics} />
        {/* a wash of paper behind the headline, so the words read over the dust */}
        <div className="absolute inset-y-0 left-0 w-[46%] pointer-events-none" style={{ background: "linear-gradient(to right, rgba(241,236,226,0.92) 0%, rgba(241,236,226,0.7) 55%, rgba(241,236,226,0) 100%)" }} />
        <div className="relative flex-1 flex flex-col justify-between gutter pt-24 pb-10 pointer-events-none">
          <div className="max-w-[30ch]">
            <div className="label text-ink-60 mb-3">The exhibition · {topics.length} rooms · {people} {people === 1 ? "person" : "people"}</div>
            <h1 className="display text-[clamp(44px,7vw,112px)]">
              Every knot
              <br />
              is a room.
            </h1>
            <p className="text-ink-60 mt-5 max-w-[40ch]">Each one is a ladder of real markers and the people who climbed it. Hover a room for what it knows. Click, and we fly in.</p>
          </div>
          <div className="max-w-xl pointer-events-auto" id="search">
            <div className="label text-ink-60 mb-3">Or search the exhibition</div>
            <SearchBox />
          </div>
        </div>
      </section>

      <section className="gutter mt-24">
        <Rise>
          <div className="label text-ink-60 mb-3">How a room works</div>
          <h2 className="heading text-[clamp(28px,4vw,56px)] max-w-[22ch] mb-12">
            Nobody draws a 45° line here.
            <br />
            You place yourself on a ladder.
          </h2>
        </Rise>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-10">
          {[
            { n: "01", Icon: Compass, h: "Pick a room", p: "Surfing, running, a new country. Anything people learn or go through. If it isn't here yet, open one and write its ladder." },
            { n: "02", Icon: Ladder, h: "Tap the markers you've hit", p: "Got barreled. Sub-3 marathon. Fed six people on time. The things people in that world actually use to size each other up, and roughly when you got there." },
            { n: "03", Icon: Pencil, h: "Draw how it felt", p: "Skill is computed from your markers, so it can't be flattered. Feeling is yours to draw, over the days that actually happened." },
            { n: "04", Icon: People, h: "Walk the path", p: "See how long people really took to reach each marker, how many never did, and read what they were going through at each one." },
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

      <section id="rooms" className="gutter mt-28 scroll-mt-20">
        <Rise>
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="label text-ink-60 mb-3">The exhibition, as a list</div>
              <h2 className="heading text-[clamp(28px,4vw,56px)]">The rooms</h2>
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
