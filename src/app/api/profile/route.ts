import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { DEV_COOKIE, getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { invalidate } from "@/lib/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/env";

/** Delete the whole account: curves, stories, likes, profile. */
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = await getDB();
  await db.deleteAccount(user.id);
  invalidate("crowd:");
  invalidate("topics:");
  if (SUPABASE_ENABLED) {
    const { serverClient } = await import("@/lib/supabase/server");
    await (await serverClient()).auth.signOut();
  } else {
    (await cookies()).delete(DEV_COOKIE);
  }
  return NextResponse.json({ ok: true });
}
