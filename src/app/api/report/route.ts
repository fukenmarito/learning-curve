import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { invalidate } from "@/lib/cache";

export async function POST(req: Request) {
  if (!rateLimit(`report:${clientKey(req)}`, 20, 60 * 60 * 1000)) return NextResponse.json({ error: "slow down" }, { status: 429 });
  const body = (await req.json()) as { target_type: "topic" | "story"; target_id: string; reporter_key?: string; reason?: string };
  if (body.target_type !== "topic" && body.target_type !== "story") return NextResponse.json({ error: "bad type" }, { status: 400 });
  if (!body.target_id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const db = await getDB();
  const key = (body.reporter_key || clientKey(req)).slice(0, 80);
  const res = await db.report(body.target_type, body.target_id, key, body.reason?.slice(0, 300) ?? null);
  if (res.hidden) invalidate("topics:");
  return NextResponse.json(res);
}
