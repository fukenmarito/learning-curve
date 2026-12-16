import { NextResponse } from "next/server";
import { getDB } from "@/lib/db";
import { cached } from "@/lib/cache";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const db = await getDB();
  if (!q) return NextResponse.json(await cached("topics:list", 30_000, () => db.listTopics()));
  return NextResponse.json(await db.searchTopics(q));
}
