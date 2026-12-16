import "server-only";
import { cookies } from "next/headers";
import { getDB } from "./db";
import { SUPABASE_ENABLED } from "./supabase/env";
import type { SessionUser } from "./types";

export const DEV_COOKIE = "lc_dev_user";

/** Who is signed in, if anyone. Works with Supabase Auth or the local-mode cookie. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  let id: string | null = null;
  let email: string | null = null;
  if (SUPABASE_ENABLED) {
    const { serverClient } = await import("./supabase/server");
    const sb = await serverClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    id = data.user.id;
    email = data.user.email ?? null;
  } else {
    const raw = (await cookies()).get(DEV_COOKIE)?.value;
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { id: string; email: string };
      id = parsed.id;
      email = parsed.email;
    } catch {
      return null;
    }
  }
  if (!id) return null;
  const db = await getDB();
  const profile = await db.getProfile(id);
  return { id, email, profile };
}

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}
