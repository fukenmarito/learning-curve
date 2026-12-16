import { NextResponse } from "next/server";
import { getCrowd } from "@/lib/crowd";
import { getDB } from "@/lib/db";
import { parseFilters } from "@/lib/filters";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic || topic.hidden) return NextResponse.json({ error: "not found" }, { status: 404 });
  const filters = parseFilters(new URL(req.url).searchParams);
  return NextResponse.json(await getCrowd(topic.id, filters));
}
