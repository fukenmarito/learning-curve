import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import SupabaseSignIn from "@/components/SupabaseSignIn";
import { DEV_COOKIE, getCurrentUser } from "@/lib/auth";
import { SUPABASE_ENABLED } from "@/lib/supabase/env";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

/** The no-verification sign-in is for your own machine. On a deployed site it stays off until Supabase is set. */
const DEV_SIGNIN_ALLOWED = process.env.VERCEL_ENV !== "production" || process.env.ALLOW_DEV_SIGNIN === "1";

async function devSignIn(formData: FormData) {
  "use server";
  if (!DEV_SIGNIN_ALLOWED) redirect("/sign-in");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = String(formData.get("next") ?? "/welcome");
  if (!/.+@.+\..+/.test(email)) redirect(`/sign-in?err=1&next=${encodeURIComponent(next)}`);
  const stableId = "dev-" + createHash("sha1").update(email).digest("hex").slice(0, 24);
  (await cookies()).set(DEV_COOKIE, JSON.stringify({ id: stableId, email }), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  redirect(`/welcome?next=${encodeURIComponent(next)}`);
}

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; err?: string }> }) {
  const { next = "/", err } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(user.profile ? next : `/welcome?next=${encodeURIComponent(next)}`);
  return (
    <div className="gutter pt-16 max-w-xl">
      <div className="label text-ink-60 mb-3">Sign in</div>
      <h1 className="heading text-[clamp(32px,5vw,56px)] mb-3">Put a name on your stories.</h1>
      <p className="text-ink-60 mb-10 max-w-[44ch]">Drawing a curve never needs an account. Signing in lets you leave stories, find people, and edit or delete your curves later.</p>
      {SUPABASE_ENABLED ? (
        <SupabaseSignIn next={next} />
      ) : !DEV_SIGNIN_ALLOWED ? (
        <div className="card p-6">
          <div className="label text-ink-60 mb-2">Not open yet</div>
          <p className="text-[15px] text-ink-60">Accounts arrive once sign-in is wired up. Drawing a curve never needs one, so go draw yours.</p>
        </div>
      ) : (
        <form action={devSignIn} className="card p-6">
          <div className="label text-ink-60 mb-2">Local mode · no email is sent</div>
          <p className="text-[15px] text-ink-60 mb-4">Supabase isn&apos;t configured, so any email signs you straight in on this machine.</p>
          <input type="hidden" name="next" value={next} />
          <input className="input" name="email" type="email" placeholder="you@somewhere.com" required autoFocus />
          {err && <p className="label text-red mt-3">That doesn&apos;t look like an email.</p>}
          <button className="btn mt-5">Continue →</button>
        </form>
      )}
    </div>
  );
}
