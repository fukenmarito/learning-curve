import { NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase/server";
import { getDB } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/";
  if (code) {
    const sb = await serverClient();
    const { data, error } = await sb.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      const profile = await (await getDB()).getProfile(data.user.id);
      return NextResponse.redirect(new URL(profile ? next : `/welcome?next=${encodeURIComponent(next)}`, url.origin));
    }
  }
  return NextResponse.redirect(new URL("/sign-in?err=link", url.origin));
}
