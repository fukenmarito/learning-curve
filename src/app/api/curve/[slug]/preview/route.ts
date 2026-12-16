import { NextResponse } from "next/server";
import { crowdCurve } from "@/lib/aggregate";
import { getDB } from "@/lib/db";
import type { Contribution } from "@/lib/types";

/** The typical path if this (not yet submitted) curve were added. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = (await req.json()) as { times: number[]; skill: number[]; feeling: number[]; duration_days: number };
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic) return NextResponse.json({ error: "not found" }, { status: 404 });
  const all = await db.getContributions(topic.id);
  const extra: Contribution = {
    id: "preview",
    topic_id: topic.id,
    user_id: null,
    anon_key: null,
    duration_days: body.duration_days,
    times: body.times,
    skill: body.skill,
    feeling: body.feeling,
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
  return NextResponse.json({ before: crowdCurve(all), after: crowdCurve([...all, extra]) });
}
