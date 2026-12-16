import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { DEV_COOKIE } from "@/lib/auth";
import { SUPABASE_ENABLED } from "@/lib/supabase/env";

export async function POST(req: Request) {
  if (SUPABASE_ENABLED) {
    const { serverClient } = await import("@/lib/supabase/server");
    await (await serverClient()).auth.signOut();
  } else {
    (await cookies()).delete(DEV_COOKIE);
  }
  return NextResponse.redirect(new URL("/", new URL(req.url).origin), { status: 303 });
}
