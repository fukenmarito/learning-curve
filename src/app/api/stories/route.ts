import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { formatDays } from "@/lib/time";
import { AGE_BANDS } from "@/lib/types";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to leave a story." }, { status: 401 });
  if (!user.profile) return NextResponse.json({ error: "Finish your profile first (a name is enough)." }, { status: 403 });
  if (!rateLimit(`story:${user.id}`, 20, 60 * 60 * 1000) || !rateLimit(`story-ip:${clientKey(req)}`, 40, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "That's a lot of stories for one hour. Come back later." }, { status: 429 });
  }
  const body = (await req.json()) as { topic_id: string; text: string; parent_id?: string | null; t_days: number; marker_id?: string | null };
  const text = String(body.text ?? "").trim();
  if (text.length < 1 || text.length > 600) return NextResponse.json({ error: "Between 1 and 600 characters." }, { status: 400 });
  const db = await getDB();
  const topic = await db.getTopicById(body.topic_id);
  if (!topic || topic.hidden) return NextResponse.json({ error: "Topic not found." }, { status: 404 });
  let parent_id: string | null = null;
  let t_days = Math.max(0, Math.round(Number(body.t_days) || 0));
  let marker_id: string | null = null;
  if (body.marker_id) {
    const markers = await db.getMarkers(topic.id);
    marker_id = markers.find((m) => m.id === body.marker_id)?.id ?? null;
  }
  if (body.parent_id) {
    const parent = await db.getStory(body.parent_id);
    if (!parent || parent.topic_id !== topic.id || parent.parent_id) return NextResponse.json({ error: "Can't reply there." }, { status: 400 });
    parent_id = parent.id;
    t_days = parent.t_days;
    marker_id = parent.marker_id;
  }
  let author_line: string | null = null;
  if (user.profile.show_details) {
    const mine = await db.getUserContributionForTopic(topic.id, user.id);
    if (mine) {
      const parts: string[] = [];
      const band = AGE_BANDS.find((b) => b.value === mine.age_band);
      if (band) parts.push(`STARTED ${band.value === "under18" ? "UNDER 18" : `AT ${band.label}`}`);
      parts.push(`${formatDays(mine.duration_days).toUpperCase()} IN`);
      author_line = parts.join(" · ");
    }
  }
  const story = await db.insertStory({ topic_id: topic.id, user_id: user.id, parent_id, t_days, marker_id, text, author_line });
  return NextResponse.json(story);
}
