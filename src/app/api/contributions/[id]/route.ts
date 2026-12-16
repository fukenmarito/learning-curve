import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { invalidateTopic } from "@/lib/crowd";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const db = await getDB();
  const c = await db.getContribution(id);
  const ok = await db.deleteContribution(id, user.id);
  if (ok && c) invalidateTopic(c.topic_id);
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
