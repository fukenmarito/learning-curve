"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import CurveChart, { valueAt, type Layer } from "./CurveChart";
import FilterChips from "./FilterChips";
import StoriesPanel from "./StoriesPanel";
import Seeds from "./Seeds";
import type { Seed } from "@/lib/hooks";
import { anonKey } from "@/lib/anon";
import { describeFilters, filtersToParams, isEmptyFilters } from "@/lib/filters";
import { readoutTime } from "@/lib/time";
import { COLORS, FEELING_WORDS, SKILL_WORDS, feelingWord, peopleLine, skillWord } from "@/lib/words";
import type { CrowdCurve, Filters, Story, Topic } from "@/lib/types";

type Mode = "skill" | "feeling" | "both";
type Drawer = "filters" | "compare" | null;

interface Props {
  topic: Topic;
  initialCrowd: CrowdCurve;
  initialStories: Story[];
  initialFilters: Filters;
  initialCompare: { a: Filters; b: Filters } | null;
  signedIn: boolean;
  openStory: { t: number } | null;
  hasSeed: boolean;
  seeds: Seed[];
  initialT: number | null;
}

async function fetchCrowd(slug: string, f: Filters): Promise<CrowdCurve> {
  const r = await fetch(`/api/curve/${slug}?${filtersToParams(f)}`);
  return r.json();
}

export default function Exhibit({ topic, initialCrowd, initialStories, initialFilters, initialCompare, signedIn, openStory, hasSeed, seeds, initialT }: Props) {
  const [mode, setMode] = useState<Mode>("skill");
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [fetched, setFetched] = useState<{ key: string; crowd: CrowdCurve } | null>(null);
  const filterKey = filtersToParams(filters).toString();
  const crowd: CrowdCurve = isEmptyFilters(filters) ? initialCrowd : fetched?.key === filterKey ? fetched.crowd : initialCrowd;
  const [drawer, setDrawer] = useState<Drawer>(initialCompare ? "compare" : !isEmptyFilters(initialFilters) ? "filters" : null);
  const [cmpA, setCmpA] = useState<Filters>(initialCompare?.a ?? {});
  const [cmpB, setCmpB] = useState<Filters>(initialCompare?.b ?? {});
  const [cmpOn, setCmpOn] = useState(!!initialCompare);
  const [crowdA, setCrowdA] = useState<CrowdCurve | null>(null);
  const [crowdB, setCrowdB] = useState<CrowdCurve | null>(null);
  const [scrubT, setScrubT] = useState<number | null>(initialT);
  const [pinned, setPinned] = useState<number | null>(initialT);
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [composeOpen, setComposeOpen] = useState(!!openStory);
  const [composeT, setComposeT] = useState(openStory?.t ?? Math.round(initialCrowd.maxDays / 4));

  // keep the URL in step so views can be shared
  useEffect(() => {
    const sp = new URLSearchParams();
    if (cmpOn && (!isEmptyFilters(cmpA) || !isEmptyFilters(cmpB))) {
      filtersToParams(cmpA, "a_").forEach((v, k) => sp.set(k, v));
      filtersToParams(cmpB, "b_").forEach((v, k) => sp.set(k, v));
    } else {
      filtersToParams(filters).forEach((v, k) => sp.set(k, v));
    }
    const qs = sp.toString();
    const url = `/curve/${topic.slug}${qs ? `?${qs}` : ""}`;
    if (window.location.pathname + window.location.search !== url) window.history.replaceState(null, "", url);
  }, [filters, cmpA, cmpB, cmpOn, topic.slug]);

  useEffect(() => {
    if (isEmptyFilters(filters)) return;
    let live = true;
    const key = filterKey;
    fetchCrowd(topic.slug, filters).then((c) => live && setFetched({ key, crowd: c }));
    return () => {
      live = false;
    };
  }, [filters, filterKey, topic.slug]);

  useEffect(() => {
    if (!cmpOn) return;
    let live = true;
    Promise.all([fetchCrowd(topic.slug, cmpA), fetchCrowd(topic.slug, cmpB)]).then(([a, b]) => {
      if (!live) return;
      setCrowdA(a);
      setCrowdB(b);
    });
    return () => {
      live = false;
    };
  }, [cmpOn, cmpA, cmpB, topic.slug]);

  const maxDays = Math.max(crowd.maxDays, crowdA?.maxDays ?? 0, crowdB?.maxDays ?? 0, 30);
  const metric: "skill" | "feeling" = mode === "feeling" ? "feeling" : "skill";
  const yWords = mode === "feeling" ? FEELING_WORDS : SKILL_WORDS;

  const layers: Layer[] = useMemo(() => {
    if (cmpOn && crowdA && crowdB) {
      return [
        { id: "a", points: crowdA[metric], color: COLORS.groupA, label: describeFilters(cmpA), band: true, count: crowdA.count },
        { id: "b", points: crowdB[metric], color: COLORS.groupB, label: describeFilters(cmpB), band: true, count: crowdB.count },
      ];
    }
    const out: Layer[] = [];
    if (mode !== "feeling") out.push({ id: "skill", points: crowd.skill, color: COLORS.skill, label: "Skill · the typical path", band: true });
    if (mode !== "skill") out.push({ id: "feeling", points: crowd.feeling, color: COLORS.feeling, label: "Feeling · the typical path", band: true });
    return out;
  }, [cmpOn, crowdA, crowdB, crowd, mode, metric, cmpA, cmpB]);

  const individuals = useMemo(() => {
    if (cmpOn || !crowd.individuals) return [];
    return crowd.individuals.flatMap((c) => {
      const out = [];
      if (mode !== "feeling") out.push({ times: c.times, values: c.skill, color: COLORS.skill });
      if (mode !== "skill") out.push({ times: c.times, values: c.feeling, color: COLORS.feeling });
      return out;
    });
  }, [crowd.individuals, mode, cmpOn]);

  const emptyNote = useMemo(() => {
    if (cmpOn) {
      if (crowdA && crowdB && (crowdA.count < 5 || crowdB.count < 5)) return "Not enough people yet in one of these groups. Try a broader pick.";
      return null;
    }
    if (crowd.count === 0 && isEmptyFilters(filters)) return null;
    if (crowd.count < 5 && !isEmptyFilters(filters)) return "Not enough people yet for this view.";
    return null;
  }, [cmpOn, crowdA, crowdB, crowd.count, filters]);

  const nearCount = scrubT == null ? stories.length : stories.filter((s) => Math.abs(Math.log1p(s.t_days / 30) - Math.log1p(scrubT / 30)) < 0.4).length;

  const readout = useMemo(() => {
    if (scrubT == null) return null;
    const parts = [readoutTime(scrubT)];
    if (cmpOn && crowdA && crowdB) {
      const a = valueAt(crowdA[metric], scrubT);
      const b = valueAt(crowdB[metric], scrubT);
      const w = metric === "skill" ? skillWord : feelingWord;
      if (a != null) parts.push(`A: ${w(a)}`);
      if (b != null) parts.push(`B: ${w(b)}`);
    } else {
      const s = valueAt(crowd.skill, scrubT);
      const f = valueAt(crowd.feeling, scrubT);
      if (s != null) parts.push(skillWord(s));
      if (f != null) parts.push(`feels ${feelingWord(f)}`);
    }
    parts.push(`${nearCount} ${nearCount === 1 ? "story" : "stories"}`);
    return parts.join(" · ").toUpperCase();
  }, [scrubT, cmpOn, crowdA, crowdB, crowd, metric, nearCount]);

  const onScrub = useCallback((t: number | null) => setScrubT(t ?? pinned), [pinned]);
  const jump = useCallback((t: number) => {
    setPinned(t);
    setScrubT(t);
    document.getElementById("chart")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const early = crowd.count < 5 && isEmptyFilters(filters) && !cmpOn;

  return (
    <div className="gutter pt-10">
      {/* wall label */}
      <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
        <div>
          <div className="label text-ink-60 mb-3">
            {topic.category ? `${topic.category} · ` : ""}
            {peopleLine(crowd.count)}
            {hasSeed && " · includes sample data"}
          </div>
          <h1 className="display text-[clamp(48px,8vw,120px)]">{topic.name}</h1>
          <div className="spectrum-rule mt-4" />
          {topic.description && <p className="text-ink-60 mt-4 max-w-[48ch]">{topic.description}</p>}
        </div>
        <div className="flex items-center gap-4">
          <Link href={`/curve/${topic.slug}/draw`} className="btn">Draw yours →</Link>
        </div>
      </div>

      {/* controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 hair-t hair-b py-3 mb-6">
        <div className="flex items-center gap-1">
          {(["skill", "feeling", "both"] as Mode[]).map((m) => (
            <button key={m} className="chip" data-active={mode === m} onClick={() => setMode(m)} disabled={cmpOn && m === "both"} style={{ opacity: cmpOn && m === "both" ? 0.4 : 1 }}>
              {m}
            </button>
          ))}
        </div>
        <div className="min-h-[16px] label text-ink flex-1 text-center hidden md:block">
          {readout ?? <span className="text-ink-40">Slide along the curve to read what people were going through</span>}
        </div>
        <div className="flex items-center gap-2">
          <button className="chip" data-active={drawer === "filters"} onClick={() => setDrawer(drawer === "filters" ? null : "filters")}>
            Filters{!isEmptyFilters(filters) && !cmpOn ? " · on" : ""}
          </button>
          <button className="chip" data-active={drawer === "compare"} onClick={() => setDrawer(drawer === "compare" ? null : "compare")}>
            Compare{cmpOn ? " · on" : ""}
          </button>
          <button className="label text-ink-40 hover:text-ink ml-2" onClick={() => reportTopic(topic.id)}>Report</button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {drawer && (
          <motion.div key={drawer} className="panel overflow-hidden mb-8" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: "easeOut" }}>
            <div className="p-6">
              {drawer === "filters" ? (
                <>
                  <div className="flex items-baseline justify-between mb-2">
                    <div className="heading text-[20px]">Show people like you</div>
                    <button className="arrow-link" onClick={() => setFilters({})}>Clear</button>
                  </div>
                  <FilterChips value={filters} onChange={(f) => { setCmpOn(false); setFilters(f); }} />
                  <p className="label text-ink-60 mt-4">Views with fewer than 5 people stay blank, so nobody can be singled out.</p>
                </>
              ) : (
                <>
                  <div className="flex items-baseline justify-between mb-2">
                    <div className="heading text-[20px]">Compare two groups</div>
                    <div className="flex gap-4">
                      <button className="chip" data-active={cmpOn} onClick={() => setCmpOn(!cmpOn)}>{cmpOn ? "Comparing" : "Turn on"}</button>
                      <button className="arrow-link" onClick={() => { setCmpA({}); setCmpB({}); setCmpOn(false); }}>Clear</button>
                    </div>
                  </div>
                  <div className="grid lg:grid-cols-2 gap-8">
                    <div>
                      <div className="label flex items-center gap-2 mb-1"><span className="inline-block w-4 h-[2px]" style={{ background: COLORS.groupA }} /> Group A · {describeFilters(cmpA)}</div>
                      <FilterChips value={cmpA} onChange={(f) => { setCmpA(f); setCmpOn(true); }} />
                    </div>
                    <div>
                      <div className="label flex items-center gap-2 mb-1"><span className="inline-block w-4 h-[2px]" style={{ background: COLORS.groupB }} /> Group B · {describeFilters(cmpB)}</div>
                      <FilterChips value={cmpB} onChange={(f) => { setCmpB(f); setCmpOn(true); }} />
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] gap-10">
        <div id="chart" className="scroll-mt-24">
          <div className="md:hidden label mb-3 min-h-[16px]">{readout}</div>
          <CurveChart
            layers={layers}
            individuals={individuals}
            maxDays={maxDays}
            yWords={yWords}
            storyTimes={stories.map((s) => s.t_days)}
            scrubT={scrubT}
            onScrub={onScrub}
            emptyNote={emptyNote}
            height={460}
          />
          {early && (
            <div className="mt-6 card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="heading text-[18px]">Early days.</div>
                <div className="text-[15px] text-ink-60">
                  {crowd.count === 0 ? "Nobody has drawn this one yet. The first curves come from people like you." : `Only ${crowd.count} ${crowd.count === 1 ? "person has" : "people have"} drawn this one. The typical path shows once there are 5.`}
                </div>
              </div>
              <Link href={`/curve/${topic.slug}/draw`} className="arrow-link">Add yours →</Link>
            </div>
          )}
          {!early && crowd.skill.length > 0 && (
            <div className="label text-ink-60 mt-4 pl-[104px] flex flex-wrap gap-x-4">
              <span>The line is the typical path · the soft band is where most people are · it fades where fewer people have got that far</span>
              {pinned != null && <button className="text-ink underline" onClick={() => { setPinned(null); setScrubT(null); }}>Unpin</button>}
            </div>
          )}
        </div>
        <div className="lg:h-[560px]">
          <StoriesPanel
            topicId={topic.id}
            topicSlug={topic.slug}
            stories={stories}
            onChange={setStories}
            scrubT={scrubT}
            maxDays={maxDays}
            signedIn={signedIn}
            composeOpen={composeOpen}
            setComposeOpen={setComposeOpen}
            composeT={composeT}
            setComposeT={setComposeT}
          />
        </div>
      </div>
      <Seeds seeds={seeds} onJump={jump} />
    </div>
  );
}

async function reportTopic(id: string) {
  if (!confirm("Report this topic? Three reports hide it until someone looks at it.")) return;
  await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target_type: "topic", target_id: id, reporter_key: anonKey() }) });
  alert("Thanks. We'll take a look.");
}
