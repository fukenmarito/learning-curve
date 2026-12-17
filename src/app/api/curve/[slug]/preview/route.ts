import { NextResponse } from "next/server";
import { crowdCurve, skillFromPlacements } from "@/lib/aggregate";
import { getMarkers } from "@/lib/crowd";
import { getDB } from "@/lib/db";
import { cleanPlacements } from "@/lib/placements";
import type { Contribution } from "@/lib/types";

/** The typical path if this (not yet submitted) contribution were added. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = (await req.json()) as { times: number[]; feeling: number[]; placements: unknown; duration_days: number };
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic) return NextResponse.json({ error: "not found" }, { status: 404 });
  const [all, markers] = await Promise.all([db.getContributions(topic.id), getMarkers(topic.id)]);
  const ids = markers.map((m) => m.id);
  const placements = cleanPlacements(body.placements, new Set(ids), body.duration_days) ?? [];
  const skill = skillFromPlacements(placements, markers, body.times, body.duration_days);
  const extra: Contribution = {
    id: "preview",
    topic_id: topic.id,
    user_id: null,
    anon_key: null,
    duration_days: body.duration_days,
    times: body.times,
    skill,
    feeling: body.feeling,
    placements,
    intensity: null,
    age_band: null,
    gender: null,
    prior_experience: null,
    prior_experience_text: null,
    learned_how: null,
    status: null,
    email: null,
    funnel: "email",
    is_seed: false,
    hidden: false,
    created_at: new Date().toISOString(),
  };
  return NextResponse.json({ before: crowdCurve(all, undefined, ids), after: crowdCurve([...all, extra], undefined, ids), skill });
}
