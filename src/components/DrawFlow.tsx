"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import CurveChart, { type Layer } from "./CurveChart";
import DrawCanvas, { columnDays, smooth } from "./DrawCanvas";
import SubmitFunnel from "./SubmitFunnel";
import ShareCard from "./ShareCard";
import { anonKey, hasDrawn, markDrawn } from "@/lib/anon";
import { compareReadout, type Readout } from "@/lib/readout";
import { drawCaption, revealStats } from "@/lib/hooks";
import { DURATION_OPTIONS } from "@/lib/time";
import { AGE_BANDS, GENDERS, type AgeBand, type CrowdCurve, type Funnel, type Gender, type LearnedHow, type Status, type Topic } from "@/lib/types";
import { COLORS, FEELING_WORDS, SKILL_WORDS } from "@/lib/words";

const N = 32;
type Step = "duration" | "skill" | "feeling" | "reveal" | "details" | "submit" | "done";

export default function DrawFlow({ topic, signedIn }: { topic: Topic; signedIn: boolean }) {
  const [step, setStep] = useState<Step>("duration");
  const [stopped, setStopped] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [skill, setSkill] = useState<(number | null)[]>(() => Array(N).fill(null));
  const [feeling, setFeeling] = useState<(number | null)[]>(() => Array(N).fill(null));
  const [preview, setPreview] = useState<{ before: CrowdCurve; after: CrowdCurve } | null>(null);
  const [revealMode, setRevealMode] = useState<"skill" | "feeling">("skill");
  const [age, setAge] = useState<AgeBand | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [prior, setPrior] = useState<boolean | null>(null);
  const [priorText, setPriorText] = useState("");
  const [how, setHow] = useState<LearnedHow | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ id: string; readout: Readout } | null>(null);
  const drawnBefore = useSyncExternalStore(
    () => () => {},
    () => hasDrawn(topic.slug),
    () => false,
  );
  const [ignoreAlready, setIgnoreAlready] = useState(false);
  const already = step === "duration" && !signedIn && drawnBefore && !ignoreAlready;

  const times = useMemo(() => (duration ? columnDays(duration, N) : []), [duration]);
  const skillDone = skill[N - 1] != null;
  const feelingDone = feeling[N - 1] != null;
  const mine = useMemo(() => {
    if (!duration) return null;
    const s = smooth(skill).map((v) => Math.round(v ?? 0));
    const f = smooth(feeling).map((v) => Math.round(v ?? 0));
    return { times, skill: s, feeling: f, duration_days: duration };
  }, [skill, feeling, times, duration]);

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

  const readout = useMemo(() => {
    if (!mine || !preview) return null;
    return compareReadout(mine, preview.before, topic.people_noun ?? "people on this curve");
  }, [mine, preview, topic.people_noun]);

  const stats = useMemo(() => (mine && preview ? revealStats(mine, preview.before, topic.people_noun ?? "people") : []), [mine, preview, topic.people_noun]);
  const skillCaption = drawCaption(skill, "skill");
  const feelingCaption = drawCaption(feeling, "feeling");

  const revealLayers: Layer[] = useMemo(() => {
    if (!preview) return [];
    const key = revealMode;
    const color = key === "skill" ? COLORS.skill : COLORS.feeling;
    const out: Layer[] = [];
    if (preview.before[key].length) out.push({ id: "before", points: preview.before[key], color, label: "The typical path today", band: true, count: preview.before.count });
    if (preview.after[key].length) out.push({ id: "after", points: preview.after[key], color: key === "skill" ? "#7b5ce0" : "#f07a1a", label: "If your curve were added", band: false });
    return out;
  }, [preview, revealMode]);

  const stepIndex = ["duration", "skill", "feeling", "reveal", "details", "submit", "done"].indexOf(step);

  if (already) {
    return (
      <div className="gutter pt-16 max-w-2xl">
        <div className="label text-ink-60 mb-3">{topic.name}</div>
        <h1 className="heading text-[clamp(28px,4vw,48px)] mb-4">Looks like you&apos;ve drawn this one already.</h1>
        <p className="text-ink-60 mb-8">One curve per person per topic keeps the typical path honest. Sign in to redraw yours, or go see how it compares.</p>
        <div className="flex gap-4">
          <Link href={`/curve/${topic.slug}`} className="btn">See the curve →</Link>
          <Link href={`/sign-in?next=/curve/${topic.slug}/draw`} className="btn btn-outline">Sign in</Link>
          <button className="arrow-link" onClick={() => setIgnoreAlready(true)}>Draw anyway</button>
        </div>
      </div>
    );
  }

  return (
    <div className="gutter pt-10">
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <div className="label text-ink-60 mb-2">
            <Link href={`/curve/${topic.slug}`} className="hover:underline">{topic.name}</Link> · Draw yours · {Math.min(stepIndex + 1, 6)} / 6
          </div>
        </div>
        <Link href={`/curve/${topic.slug}`} className="arrow-link">Back to the curve →</Link>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.35 }}>
          {step === "duration" && (
            <div className="max-w-3xl">
              <h1 className="heading text-[clamp(32px,5vw,64px)] mb-8">{stopped ? "How long did you do it for?" : "How long have you been at it?"}</h1>
              <div className="flex flex-wrap gap-2 mb-6">
                {DURATION_OPTIONS.map((o) => (
                  <button key={o.days} className="chip !text-[13px] !px-4 !py-3" data-active={duration === o.days} onClick={() => setDuration(o.days)}>
                    {o.label}
                  </button>
                ))}
              </div>
              <button className="arrow-link text-ink-60 mb-10" onClick={() => setStopped(!stopped)}>
                {stopped ? "Still doing it, actually →" : "I stopped →"}
              </button>
              <div>
                <button className="btn" disabled={!duration} onClick={() => setStep("skill")}>Next: draw how good you got →</button>
              </div>
            </div>
          )}

          {step === "skill" && duration && (
            <div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-2">How good were you, over time?</h1>
              <p className="text-ink-60 mb-6 max-w-[52ch]">Start at the left and drag to the right. Don&apos;t overthink it: plateaus, dips and jumps are the point.</p>
              <DrawCanvas maxDays={duration} values={skill} onChange={setSkill} yWords={SKILL_WORDS} color={COLORS.skill} startValue={3} />
              <div className="label text-ink mt-3 pl-[104px] min-h-[16px]" aria-live="polite">{skillCaption}</div>
              <div className="flex items-center gap-6 mt-6">
                <button className="btn" disabled={!skillDone} onClick={() => setStep("feeling")}>Next: how it felt →</button>
                <button className="arrow-link text-ink-60" onClick={() => setSkill(Array(N).fill(null))}>Clear</button>
                {!skillDone && <span className="label text-ink-40">Draw all the way to the right edge</span>}
              </div>
            </div>
          )}

          {step === "feeling" && duration && (
            <div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-2">And how did it feel?</h1>
              <p className="text-ink-60 mb-6 max-w-[52ch]">Your skill line is there in the background for reference. This one is about the inside.</p>
              <DrawCanvas maxDays={duration} values={feeling} onChange={setFeeling} yWords={FEELING_WORDS} color={COLORS.feeling} startValue={50} reference={{ values: skill, color: COLORS.skill }} />
              <div className="label text-ink mt-3 pl-[104px] min-h-[16px]" aria-live="polite">{feelingCaption}</div>
              <div className="flex items-center gap-6 mt-6">
                <button className="btn" disabled={!feelingDone} onClick={reveal}>See how you compare →</button>
                <button className="arrow-link text-ink-60" onClick={() => setFeeling(Array(N).fill(null))}>Clear</button>
                <button className="arrow-link text-ink-60" onClick={() => setStep("skill")}>← Back</button>
              </div>
            </div>
          )}

          {step === "reveal" && mine && (
            <div>
              <div className="label text-ink mb-3 min-h-[16px]">{readout?.headline ?? (preview ? "" : "Drawing the crowd in…")}</div>
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-6">Here&apos;s everyone else.</h1>
              <div className="flex items-center gap-1 mb-4">
                {(["skill", "feeling"] as const).map((m) => (
                  <button key={m} className="chip" data-active={revealMode === m} onClick={() => setRevealMode(m)}>{m}</button>
                ))}
              </div>
              {preview ? (
                <CurveChart
                  layers={revealLayers}
                  individuals={preview.before.individuals?.map((c) => ({ times: c.times, values: c[revealMode], color: revealMode === "skill" ? COLORS.skill : COLORS.feeling })) ?? []}
                  you={{ times: mine.times, values: mine[revealMode], label: "You" }}
                  maxDays={Math.max(mine.duration_days, preview.before.maxDays)}
                  yWords={revealMode === "skill" ? SKILL_WORDS : FEELING_WORDS}
                  height={440}
                />
              ) : (
                <div className="h-[440px]" />
              )}
              {stats.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-5 pl-[104px]">
                  {stats.map((t) => (
                    <span key={t} className="chip !cursor-default !text-[12px] !normal-case !tracking-normal">{t}</span>
                  ))}
                </div>
              )}
              {preview && preview.before.count < 5 && (
                <p className="text-ink-60 text-[15px] mt-4 pl-[104px]">
                  {preview.before.count === 0 ? "Nobody else has drawn this one yet. Yours will be the first on the wall." : `Only ${preview.before.count} other ${preview.before.count === 1 ? "person has" : "people have"} drawn this. The typical path appears at 5.`}
                </p>
              )}
              <div className="flex items-center gap-6 mt-8">
                <button className="btn" onClick={() => setStep("details")}>Add a few details →</button>
                <button className="arrow-link text-ink-60" onClick={() => setStep("submit")}>Skip to adding my curve</button>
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
              <h1 className="heading text-[clamp(28px,4vw,52px)] mb-10">Your curve is on the wall.</h1>
              <ShareCard contributionId={result.id} topicName={topic.name} />
              <div className="flex flex-wrap items-center gap-6 mt-12 hair-t pt-8">
                <Link href={`/curve/${topic.slug}?story=1&t=${Math.round((duration ?? 365) / 3)}`} className="btn">Leave a story on the curve →</Link>
                <Link href={`/curve/${topic.slug}`} className="arrow-link">See the curve →</Link>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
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
