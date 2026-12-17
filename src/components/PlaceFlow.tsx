"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import CurveChart, { type Layer } from "./CurveChart";
import DrawCanvas, { columnDays, smooth } from "./DrawCanvas";
import LadderChart from "./LadderChart";
import SubmitFunnel from "./SubmitFunnel";
import ShareCard from "./ShareCard";
import { anonKey, hasDrawn, markDrawn } from "@/lib/anon";
import { skillFromPlacements } from "@/lib/aggregate";
import { compareReadout, type Readout } from "@/lib/readout";
import { drawCaption, revealStats } from "@/lib/hooks";
import { DURATION_OPTIONS } from "@/lib/time";
import { whenOptions } from "@/lib/when";
import { AGE_BANDS, GENDERS, INTENSITIES, TIERS, type AgeBand, type CrowdCurve, type Funnel, type Gender, type Intensity, type LearnedHow, type MarkerWithStats, type Placement, type Status, type Topic } from "@/lib/types";
import { COLORS, FEELING_WORDS, SKILL_WORDS, tierWord } from "@/lib/words";

const N = 32;
type Step = "duration" | "ladder" | "feeling" | "reveal" | "details" | "submit" | "done";
const STEPS: Step[] = ["duration", "ladder", "feeling", "reveal", "details", "submit", "done"];

/**
 * Placing yourself in a room. You don't draw skill: you tap the markers you've hit and roughly when, and the line
 * is computed from that. Then you draw how it felt, over your own markers.
 */
export default function PlaceFlow({ topic, markers: initialMarkers, signedIn }: { topic: Topic; markers: MarkerWithStats[]; signedIn: boolean }) {
  const [step, setStepRaw] = useState<Step>("duration");
  const setStep = (s: Step) => {
    setStepRaw(s);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [stopped, setStopped] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [intensity, setIntensity] = useState<Intensity | null>(null);
  const [markers, setMarkers] = useState(initialMarkers);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [feeling, setFeeling] = useState<(number | null)[]>(() => Array(N).fill(null));
  const [preview, setPreview] = useState<{ before: CrowdCurve; after: CrowdCurve; skill: number[] } | null>(null);
  const [revealMode, setRevealMode] = useState<"ladder" | "skill" | "feeling">("ladder");
  const [age, setAge] = useState<AgeBand | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [prior, setPrior] = useState<boolean | null>(null);
  const [priorText, setPriorText] = useState("");
  const [how, setHow] = useState<LearnedHow | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ id: string; readout: Readout } | null>(null);
  const [proposing, setProposing] = useState(false);
  const drawnBefore = useSyncExternalStore(
    () => () => {},
    () => hasDrawn(topic.slug),
    () => false,
  );
  const [ignoreAlready, setIgnoreAlready] = useState(false);
  const already = step === "duration" && !signedIn && drawnBefore && !ignoreAlready;

  const times = useMemo(() => (duration ? columnDays(duration, N) : []), [duration]);
  const skill = useMemo(() => (duration ? skillFromPlacements(placements, markers, times, duration) : []), [placements, markers, times, duration]);
  const feelingDone = feeling[N - 1] != null;
  const mine = useMemo(() => {
    if (!duration) return null;
    const f = smooth(feeling).map((v) => Math.round(v ?? 0));
    return { times, skill, feeling: f, duration_days: duration, placements };
  }, [feeling, skill, times, duration, placements]);
  const noun = topic.people_noun ?? "people";

  function place(markerId: string, t: number | null) {
    setPlacements((ps) => {
      const rest = ps.filter((p) => p.marker_id !== markerId);
      return t == null ? rest : [...rest, { marker_id: markerId, t_days: t }];
    });
  }

  async function reveal() {
    if (!mine) return;
    setStep("reveal");
    const r = await fetch(`/api/curve/${topic.slug}/preview`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(mine) });
    if (r.ok) setPreview(await r.json());
  }

  async function submit(funnel: Funnel, email: string | null) {
    if (!mine) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/contributions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: topic.slug,
          ...mine,
          intensity,
          age_band: age,
          gender,
          prior_experience: prior,
          prior_experience_text: priorText || null,
          learned_how: how,
          status: status ?? (stopped ? "stopped" : "ongoing"),
          email,
          funnel,
          anon_key: anonKey(),
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Something went wrong");
      markDrawn(topic.slug);
      setResult(j);
      setStep("done");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const readout = useMemo(() => (mine && preview ? compareReadout(mine, preview.before, markers, noun) : null), [mine, preview, markers, noun]);
  const stats = useMemo(() => (mine && preview ? revealStats(mine, preview.before, noun) : []), [mine, preview, noun]);
  const feelingCaption = drawCaption(feeling, "feeling");
  const placed = placements.length;
  const topTier = Math.max(-1, ...placements.map((p) => markers.find((m) => m.id === p.marker_id)).filter((m) => m?.counts).map((m) => m!.tier));
  const marks = useMemo(() => placements.map((p) => ({ t: p.t_days, label: markers.find((m) => m.id === p.marker_id)?.label ?? "" })).sort((a, b) => a.t - b.t), [placements, markers]);

  const revealLayers: Layer[] = useMemo(() => {
    if (!preview || revealMode === "ladder") return [];
    const key = revealMode;
    const out: Layer[] = [];
    if (preview.before[key].length) out.push({ id: "before", points: preview.before[key], color: COLORS.data, label: "The typical path today", band: true, count: preview.before.count });
    return out;
  }, [preview, revealMode]);

  const stepIndex = STEPS.indexOf(step);

  if (already) {
    return (
      <div className="gutter pt-16 max-w-2xl">
        <div className="label text-ink-60 mb-3">{topic.name}</div>
        <h1 className="heading text-[clamp(28px,4vw,48px)] mb-4">Looks like you&apos;re already on this ladder.</h1>
        <p className="text-ink-60 mb-8">One place per person per room keeps it honest. Sign in to redo yours, or go see how it compares.</p>
        <div className="flex gap-4">
          <Link href={`/curve/${topic.slug}`} className="btn">See the room →</Link>
          <Link href={`/sign-in?next=/curve/${topic.slug}/draw`} className="btn btn-outline">Sign in</Link>
          <button className="arrow-link" onClick={() => setIgnoreAlready(true)}>Do it anyway</button>
        </div>
      </div>
    );
  }

  return (
    <div className="gutter pt-10">
      <div className="flex items-baseline justify-between mb-6">
        <div className="label text-ink-60">
          <Link href={`/curve/${topic.slug}`} className="hover:underline">{topic.name}</Link> · Place yourself · {Math.min(stepIndex + 1, 6)} / 6
        </div>
        <Link href={`/curve/${topic.slug}`} className="arrow-link">Back to the room →</Link>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.35 }}>
          {step === "duration" && (
            <div className="max-w-3xl">
              <h1 className="heading text-[clamp(32px,5vw,64px)] mb-8">{stopped ? "How long did you do it for?" : "How long have you been at it?"}</h1>
              <div className="flex flex-wrap gap-2 mb-6">
                {DURATION_OPTIONS.map((o) => (
                  <button key={o.days} className="chip !text-[13px] !px-4 !py-3" data-active={duration === o.days} onClick={() => { setDuration(o.days); setPlacements((ps) => ps.filter((p) => p.t_days <= o.days * 1.05)); }}>
                    {o.label}
                  </button>
                ))}
              </div>
              <button className="arrow-link text-ink-60 mb-10" onClick={() => setStopped(!stopped)}>
                {stopped ? "Still doing it, actually →" : "I stopped →"}
              </button>
              <div className="label text-ink-60 mb-3">And about how often?</div>
              <div className="flex flex-wrap gap-2 mb-10">
                {INTENSITIES.map((o) => (
                  <button key={o.value} className="chip !text-[13px] !px-4 !py-3" data-active={intensity === o.value} onClick={() => setIntensity(intensity === o.value ? null : o.value)}>
                    {o.label}
                  </button>
                ))}
              </div>
              <button className="btn" disabled={!duration} onClick={() => setStep("ladder")}>Next: the ladder →</button>
            </div>
          )}

          {step === "ladder" && duration && (
            <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-10">
              <div>
                <h1 className="heading text-[clamp(28px,4vw,52px)] mb-2">Where are you on the ladder?</h1>
                <p className="text-ink-60 mb-8 max-w-[56ch]">Tap what you&apos;ve done, and roughly when. Skip what you haven&apos;t. Nobody&apos;s checking, and nobody draws a line here: your line comes from this.</p>
                <Ladder markers={markers} placements={placements} duration={duration} onPlace={place} />
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  {proposing ? (
                    <Propose topicId={topic.id} onDone={(m) => { setMarkers((ms) => [...ms, m].sort((a, b) => a.tier - b.tier || a.order - b.order)); setProposing(false); }} onCancel={() => setProposing(false)} />
                  ) : (
                    <button className="arrow-link text-ink-60" onClick={() => setProposing(true)}>Something missing? Propose a marker →</button>
                  )}
                </div>
                <div className="flex items-center gap-6 mt-10">
                  <button className="btn" onClick={() => setStep("feeling")}>Next: how it felt →</button>
                  <button className="arrow-link text-ink-60" onClick={() => setStep("duration")}>← Back</button>
                  {placed === 0 && <span className="label text-ink-40">Nothing yet? That&apos;s a real answer too.</span>}
                </div>
              </div>
              <aside className="lg:sticky lg:top-6 self-start">
                <div className="card p-5">
                  <div className="label text-ink-60 mb-1">Your line so far</div>
                  <div className="heading text-[22px] mb-3">{topTier < 0 ? "Just started" : tierWord(topTier)}</div>
                  <MiniLine times={times} values={skill} maxDays={duration} />
                  <p className="text-[13px] text-ink-60 mt-3">{placed === 0 ? "Tap a marker and watch it move." : `${placed} ${placed === 1 ? "marker" : "markers"} placed. Each one lifts the line at the moment you hit it; it sits where it is after the last.`}</p>
                </div>
              </aside>
            </div>
          )}

          {step === "feeling" && duration && (
            <div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-2">And how did it feel?</h1>
              <p className="text-ink-60 mb-6 max-w-[52ch]">Your markers are on the timeline. Draw the inside of it over them: the dip, the click, the grind. Start at the left.</p>
              <DrawCanvas maxDays={duration} values={feeling} onChange={setFeeling} yWords={FEELING_WORDS} color={COLORS.data} startValue={50} marks={marks} reference={{ values: skill, color: "#1a1814" }} />
              <div className="label text-ink mt-3 pl-[104px] min-h-[16px]" aria-live="polite">{feelingCaption}</div>
              <div className="flex items-center gap-6 mt-6">
                <button className="btn" disabled={!feelingDone} onClick={reveal}>See how you compare →</button>
                <button className="arrow-link text-ink-60" onClick={() => setFeeling(Array(N).fill(null))}>Clear</button>
                <button className="arrow-link text-ink-60" onClick={() => setStep("ladder")}>← Back</button>
                {!feelingDone && <span className="label text-ink-40">Draw all the way to the right edge</span>}
              </div>
            </div>
          )}

          {step === "reveal" && mine && (
            <div>
              <div className="label text-ink mb-3 min-h-[16px]">{readout?.headline ?? (preview ? "" : "Drawing the crowd in…")}</div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-6">Here&apos;s everyone else.</h1>
              <div className="flex items-center gap-1 mb-4">
                {(["ladder", "skill", "feeling"] as const).map((m) => (
                  <button key={m} className="chip" data-active={revealMode === m} onClick={() => setRevealMode(m)}>{m}</button>
                ))}
              </div>
              {preview ? (
                revealMode === "ladder" ? (
                  <LadderChart markers={markers} ladder={preview.before.ladder} maxDays={Math.max(mine.duration_days, preview.before.maxDays, 30)} noun={noun} mine={placements} showProposed={false} />
                ) : (
                  <CurveChart
                    layers={revealLayers}
                    individuals={preview.before.individuals?.map((c) => ({ times: c.times, values: c[revealMode], color: COLORS.data })) ?? []}
                    you={{ times: mine.times, values: mine[revealMode], label: "You" }}
                    maxDays={Math.max(mine.duration_days, preview.before.maxDays)}
                    yWords={revealMode === "skill" ? SKILL_WORDS : FEELING_WORDS}
                    height={440}
                  />
                )
              ) : (
                <div className="h-[440px]" />
              )}
              {revealMode === "ladder" && <div className="label text-ink-60 mt-3">◆ you · <span className="text-data">●</span> the typical moment · the bar is where the middle half of {noun} got there</div>}
              {stats.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-5">
                  {stats.map((t) => (
                    <span key={t} className="chip !cursor-default !text-[12px] !normal-case !tracking-normal">{t}</span>
                  ))}
                </div>
              )}
              {preview && preview.before.count < 5 && (
                <p className="text-ink-60 text-[15px] mt-4">
                  {preview.before.count === 0 ? "Nobody else is on this ladder yet. You'd be the first." : `Only ${preview.before.count} other ${preview.before.count === 1 ? "person is" : "people are"} on it. The typical path appears at 5.`}
                </p>
              )}
              <div className="flex items-center gap-6 mt-8">
                <button className="btn" onClick={() => setStep("details")}>Add a few details →</button>
                <button className="arrow-link text-ink-60" onClick={() => setStep("submit")}>Skip to adding mine</button>
              </div>
            </div>
          )}

          {step === "details" && (
            <div className="max-w-3xl">
              <div className="label text-ink-60 mb-3">All optional · shown only as groups, never on their own</div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-8">A few things about you.</h1>
              <Row label="Age when you started">
                {AGE_BANDS.map((a) => <button key={a.value} className="chip" data-active={age === a.value} onClick={() => setAge(age === a.value ? null : a.value)}>{a.label}</button>)}
              </Row>
              <Row label="Gender">
                {GENDERS.map((g) => <button key={g.value} className="chip" data-active={gender === g.value} onClick={() => setGender(gender === g.value ? null : g.value)}>{g.label}</button>)}
              </Row>
              <Row label="Related experience before?">
                <button className="chip" data-active={prior === true} onClick={() => setPrior(prior === true ? null : true)}>Yes</button>
                <button className="chip" data-active={prior === false} onClick={() => setPrior(prior === false ? null : false)}>No</button>
                {prior && <input className="input !w-56 !py-1 !text-[15px] ml-2" placeholder="e.g. skateboarding" maxLength={120} value={priorText} onChange={(e) => setPriorText(e.target.value)} />}
              </Row>
              <Row label="How did you learn?">
                <button className="chip" data-active={how === "lessons"} onClick={() => setHow(how === "lessons" ? null : "lessons")}>Lessons or coach</button>
                <button className="chip" data-active={how === "self"} onClick={() => setHow(how === "self" ? null : "self")}>Self-taught</button>
              </Row>
              <Row label="And now?">
                {([["ongoing", "Still doing it"], ["plateaued", "Plateaued"], ["stopped", "Stopped"]] as [Status, string][]).map(([v, l]) => (
                  <button key={v} className="chip" data-active={(status ?? (stopped ? "stopped" : null)) === v} onClick={() => setStatus(status === v ? null : v)}>{l}</button>
                ))}
              </Row>
              <div className="flex items-center gap-6 mt-8">
                <button className="btn" onClick={() => setStep("submit")}>Next →</button>
                <button className="arrow-link text-ink-60" onClick={() => setStep("reveal")}>← Back</button>
              </div>
            </div>
          )}

          {step === "submit" && (
            <div className="max-w-4xl">
              <SubmitFunnel signedIn={signedIn} busy={busy} error={error} onSubmit={submit} />
            </div>
          )}

          {step === "done" && result && (
            <div>
              <div className="label text-ink mb-3">{result.readout.headline}</div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-10">You&apos;re on the ladder.</h1>
              <ShareCard contributionId={result.id} topicName={topic.name} />
              <div className="flex flex-wrap items-center gap-6 mt-12 hair-t pt-8">
                <Link href={`/curve/${topic.slug}?story=1&t=${Math.round(placements.length ? Math.max(...placements.map((p) => p.t_days)) : (duration ?? 365) / 3)}`} className="btn">Tell the story of one of those days →</Link>
                <Link href={`/curve/${topic.slug}`} className="arrow-link">See the room →</Link>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** The ladder as a form: rows by tier, "when?" chips on each. */
function Ladder({ markers, placements, duration, onPlace }: { markers: MarkerWithStats[]; placements: Placement[]; duration: number; onPlace: (id: string, t: number | null) => void }) {
  const opts = whenOptions(duration);
  const by = new Map(placements.map((p) => [p.marker_id, p.t_days]));
  const tiers = Array.from(new Set(markers.map((m) => m.tier))).sort();
  return (
    <div className="hair-t">
      {tiers.map((tier) => (
        <div key={tier} className="hair-b py-4">
          <div className="label text-ink-60 mb-3">{["0", "I", "II", "III", "IV"][tier]} · {TIERS[tier]}</div>
          {markers
            .filter((m) => m.tier === tier)
            .map((m) => {
              const t = by.get(m.id);
              const on = t != null;
              return (
                <div key={m.id} className="grid sm:grid-cols-[minmax(200px,1fr)_2fr] gap-x-6 gap-y-2 py-3 items-start" data-on={on}>
                  <button type="button" className="text-left group" onClick={() => onPlace(m.id, on ? null : opts[Math.min(opts.length - 1, Math.floor(opts.length / 2))].days)}>
                    <span className="inline-flex items-start gap-3">
                      <span className={`mt-[5px] inline-block w-3 h-3 border border-ink shrink-0 transition-colors ${on ? "bg-ink" : "group-hover:bg-faint"}`} />
                      <span>
                        <span className={`heading text-[17px] ${on ? "" : "text-ink"}`}>{m.group ? "↳ " : ""}{m.label}</span>
                        {m.detail && <span className="block text-[13px] text-ink-60">{m.detail}</span>}
                        {!m.adopted && <span className="block label text-ink-40 mt-1">proposed · {m.placed}/3 placed</span>}
                        {!m.counts && <span className="block label text-ink-40 mt-1">flavour · doesn&apos;t move your tier</span>}
                      </span>
                    </span>
                  </button>
                  <div className="flex flex-wrap gap-1.5">
                    {opts.map((o) => (
                      <button key={o.days} type="button" className="chip !px-2.5 !py-1.5 !text-[10px]" data-active={t === o.days} onClick={() => onPlace(m.id, t === o.days ? null : o.days)}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
}

function Propose({ topicId, onDone, onCancel }: { topicId: string; onDone: (m: MarkerWithStats) => void; onCancel: () => void }) {
  const [label, setLabel] = useState("");
  const [tier, setTier] = useState(2);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="card p-5 w-full"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        const r = await fetch("/api/markers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic_id: topicId, label, tier, proposed_by: anonKey() }) });
        const j = await r.json();
        setBusy(false);
        if (!r.ok) return setErr(j.error ?? "Could not add it");
        onDone(j);
      }}
    >
      <div className="label text-ink-60 mb-2">Propose a marker · it joins the ladder once three people place it</div>
      <input className="input" placeholder="e.g. Got barreled" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} autoFocus />
      <div className="flex flex-wrap gap-2 mt-4">
        {TIERS.map((w, i) => (
          <button key={w} type="button" className="chip" data-active={tier === i} onClick={() => setTier(i)}>{w}</button>
        ))}
      </div>
      {err && <p className="label text-red mt-3">{err}</p>}
      <div className="flex gap-4 mt-4">
        <button className="btn btn-sm" disabled={busy || label.trim().length < 3}>Add it</button>
        <button type="button" className="arrow-link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

/** A tiny version of your computed line, for the ladder step. */
function MiniLine({ times, values, maxDays }: { times: number[]; values: number[]; maxDays: number }) {
  const w = 300,
    h = 90;
  const k = Math.log1p(maxDays / 30);
  const pts = times.map((t, i) => `${(Math.log1p(t / 30) / k) * (w - 2) + 1},${h - 2 - (values[i] / 100) * (h - 4)}`).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="block">
      {[0, 25, 50, 75, 100].map((v) => <line key={v} x1={0} x2={w} y1={h - 2 - (v / 100) * (h - 4)} y2={h - 2 - (v / 100) * (h - 4)} stroke="currentColor" strokeOpacity="0.07" />)}
      <polyline points={pts} fill="none" stroke="#1a1814" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid sm:grid-cols-[220px_1fr] gap-3 py-4 hair-b items-center">
      <div className="label text-ink-60">{label}</div>
      <div className="flex flex-wrap gap-2 items-center">{children}</div>
    </div>
  );
}
