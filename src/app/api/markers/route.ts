import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { invalidateTopic } from "@/lib/crowd";
import { clientKey, rateLimit } from "@/lib/ratelimit";

/** Propose a marker for a room. It shows as "proposed" until three people have placed it. */
export async function POST(req: Request) {
  if (!rateLimit(`marker:${clientKey(req)}`, 10, 60 * 60 * 1000)) return NextResponse.json({ error: "That's a lot of markers for one hour." }, { status: 429 });
  const body = await req.json();
  const db = await getDB();
  const topic = await db.getTopicById(String(body.topic_id ?? ""));
  if (!topic || topic.hidden) return NextResponse.json({ error: "Topic not found." }, { status: 404 });
  const label = String(body.label ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  if (label.length < 3) return NextResponse.json({ error: "Say what it is, in a few words." }, { status: 400 });
  const tier = Math.round(Number(body.tier));
  if (!(tier >= 0 && tier <= 4)) return NextResponse.json({ error: "Pick a tier." }, { status: 400 });
  const kind = body.kind === "standing" || body.kind === "threshold" ? body.kind : "did";
  const existing = await db.getMarkers(topic.id);
  if (existing.some((m) => m.label.toLowerCase() === label.toLowerCase())) return NextResponse.json({ error: "That one's already on the ladder." }, { status: 409 });
  if (existing.length >= 40) return NextResponse.json({ error: "This ladder is full." }, { status: 400 });
  const m = await db.proposeMarker({ topic_id: topic.id, label, detail: typeof body.detail === "string" ? body.detail.trim().slice(0, 120) || null : null, tier, kind, proposed_by: String(body.proposed_by ?? clientKey(req)).slice(0, 80) });
  invalidateTopic(topic.id);
  return NextResponse.json({ ...m, placed: 0, adopted: false });
}
