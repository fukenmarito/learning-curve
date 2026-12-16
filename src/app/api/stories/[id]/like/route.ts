import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to like stories." }, { status: 401 });
  const { id } = await params;
  const db = await getDB();
  try {
    return NextResponse.json(await db.toggleLike(id, user.id));
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
