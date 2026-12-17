import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { getCrowd, getMarkers, invalidateTopic } from "@/lib/crowd";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { compareReadout } from "@/lib/readout";
import { skillFromPlacements } from "@/lib/aggregate";
import { cleanPlacements } from "@/lib/placements";
import { INTENSITIES, type AgeBand, type Funnel, type Gender, type Intensity, type LearnedHow, type NewContribution, type Status } from "@/lib/types";

const AGES = ["under18", "18-24", "25-34", "35-49", "50+"];
const GENDERS = ["woman", "man", "nonbinary", "na"];
const FUNNELS = ["email", "instagram-yes", "instagram-no-then-submitted", "account"];

function cleanSeries(arr: unknown): number[] | null {
  if (!Array.isArray(arr) || arr.length < 8 || arr.length > 80) return null;
  const out = arr.map((v) => Math.round(Math.max(0, Math.min(100, Number(v)))));
  return out.some((v) => Number.isNaN(v)) ? null : out;
}

export async function POST(req: Request) {
  if (!rateLimit(`contrib:${clientKey(req)}`, 12, 60 * 60 * 1000)) return NextResponse.json({ error: "That's a lot of curves for one hour. Come back later." }, { status: 429 });
  const body = await req.json();
  const db = await getDB();
  const topic = await db.getTopic(String(body.slug ?? ""));
  if (!topic || topic.hidden) return NextResponse.json({ error: "Topic not found." }, { status: 404 });

  const duration = Math.round(Number(body.duration_days));
  if (!(duration > 0 && duration <= 60 * 365)) return NextResponse.json({ error: "Bad duration." }, { status: 400 });
  const feeling = cleanSeries(body.feeling);
  const times = Array.isArray(body.times) ? body.times.map((t: unknown) => Math.round(Number(t))) : null;
  if (!feeling || !times || times.length !== feeling.length) return NextResponse.json({ error: "Bad curve." }, { status: 400 });
  for (let i = 0; i < times.length; i++) {
    if (Number.isNaN(times[i]) || times[i] < 0 || times[i] > duration + 1 || (i > 0 && times[i] < times[i - 1])) return NextResponse.json({ error: "Bad times." }, { status: 400 });
  }
  const markers = await getMarkers(topic.id);
  const placements = cleanPlacements(body.placements, new Set(markers.map((m) => m.id)), duration);
  if (!placements) return NextResponse.json({ error: "Bad placements." }, { status: 400 });
  const skill = skillFromPlacements(placements, markers, times, duration);

  const user = await getCurrentUser();
  const anon_key = user ? null : String(body.anon_key ?? "").slice(0, 80) || null;
  if (!user) {
    if (!anon_key) return NextResponse.json({ error: "Missing key." }, { status: 400 });
    if (await db.hasAnonContribution(topic.id, anon_key)) return NextResponse.json({ error: "You've already placed yourself on this one from this browser. Sign in to redo it." }, { status: 409 });
  }

  const funnel = (FUNNELS.includes(body.funnel) ? body.funnel : user ? "account" : "email") as Funnel;
  const email = user?.email ?? (typeof body.email === "string" && /.+@.+\..+/.test(body.email) ? body.email.trim().slice(0, 200) : null);
  if (!user && funnel === "email" && !email) return NextResponse.json({ error: "Please add an email, or follow us on Instagram instead." }, { status: 400 });

  const crowdBefore = await getCrowd(topic.id);

  const c: NewContribution = {
    topic_id: topic.id,
    user_id: user?.id ?? null,
    anon_key,
    duration_days: duration,
    times,
    skill,
    feeling,
    placements,
    intensity: INTENSITIES.some((i) => i.value === body.intensity) ? (body.intensity as Intensity) : null,
    age_band: AGES.includes(body.age_band) ? (body.age_band as AgeBand) : null,
    gender: GENDERS.includes(body.gender) ? (body.gender as Gender) : null,
    prior_experience: typeof body.prior_experience === "boolean" ? body.prior_experience : null,
    prior_experience_text: typeof body.prior_experience_text === "string" ? body.prior_experience_text.trim().slice(0, 120) || null : null,
    learned_how: body.learned_how === "lessons" || body.learned_how === "self" ? (body.learned_how as LearnedHow) : null,
    status: ["ongoing", "plateaued", "stopped"].includes(body.status) ? (body.status as Status) : null,
    email,
    funnel,
  };

  if (user) {
    const prev = await db.getUserContributionForTopic(topic.id, user.id);
    if (prev) await db.deleteContribution(prev.id, user.id);
  }
  const row = await db.insertContribution(c);
  invalidateTopic(topic.id);
  const readout = compareReadout({ times, skill, feeling, duration_days: duration, placements }, crowdBefore, markers, topic.people_noun ?? "people on this curve");
  return NextResponse.json({ id: row.id, readout });
}
