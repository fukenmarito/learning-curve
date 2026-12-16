"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";

export default function SupabaseSignIn({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function magic(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await browserClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  async function google() {
    setBusy(true);
    const { error } = await browserClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="card p-6">
        <div className="heading text-[22px] mb-2">Check your email.</div>
        <p className="text-ink-60 text-[15px]">We sent a sign-in link to {email}. It opens right back here.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-8">
      <form onSubmit={magic} className="hair-t pt-5">
        <div className="label text-ink-60 mb-3">Email link</div>
        <input className="input" type="email" required placeholder="you@somewhere.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn mt-5" disabled={busy || !email}>Send me a link →</button>
      </form>
      <div className="hair-t pt-5">
        <div className="label text-ink-60 mb-3">Or</div>
        <button className="btn btn-outline" onClick={google} disabled={busy}>Continue with Google</button>
      </div>
      {error && <p className="label text-red">{error}</p>}
    </div>
  );
}
