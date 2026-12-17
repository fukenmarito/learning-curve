"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Funnel } from "@/lib/types";

interface Props {
  signedIn: boolean;
  busy: boolean;
  error: string | null;
  onSubmit: (funnel: Funnel, email: string | null) => void;
}

type Pop = null | "really" | "yes" | "no";

export default function SubmitFunnel({ signedIn, busy, error, onSubmit }: Props) {
  const [email, setEmail] = useState("");
  const [pop, setPop] = useState<Pop>(null);
  const awaiting = useRef(false);
  const ig = process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com/";

  useEffect(() => {
    function back() {
      if (awaiting.current && document.visibilityState === "visible") {
        awaiting.current = false;
        setTimeout(() => setPop("really"), 300);
      }
    }
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, []);

  function openInstagram() {
    awaiting.current = true;
    setPop(null);
    window.open(ig, "_blank", "noopener");
    // if the tab never loses focus (popup blocked, same window), still ask
    setTimeout(() => {
      if (awaiting.current && document.visibilityState === "visible" && document.hasFocus()) {
        awaiting.current = false;
        setPop("really");
      }
    }, 2500);
  }

  return (
    <div>
      <div className="label text-ink-60 mb-3">Last thing</div>
      <h2 className="heading text-[clamp(28px,4vw,48px)] mb-3">Want your place to count?</h2>
      <p className="text-ink-60 mb-8 max-w-[46ch]">Drop your email or follow us on Instagram. Honour system. Your email is never shown to anyone.</p>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="hair-t pt-5">
          <div className="label text-ink-60 mb-4">{signedIn ? "You're signed in" : "Email"}</div>
          {signedIn ? (
            <button className="btn" disabled={busy} onClick={() => onSubmit("account", null)}>Put me on the ladder →</button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit("email", email.trim());
              }}
            >
              <input className="input" type="email" required placeholder="you@somewhere.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn mt-5" disabled={busy || !email.trim()}>Put me on the ladder →</button>
            </form>
          )}
        </div>
        <div className="hair-t pt-5">
          <div className="label text-ink-60 mb-4">Instagram</div>
          <p className="text-[15px] text-ink-60 mb-5 max-w-[34ch]">Follow the project and come back to this tab.</p>
          <button className="btn btn-outline" disabled={busy} onClick={openInstagram}>Follow on Instagram ↗</button>
        </div>
      </div>
      {error && <p className="label text-red mt-6">{error}</p>}

      <AnimatePresence>
        {pop && (
          <motion.div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/20 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="card bg-bone p-10 max-w-md w-full text-center" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 4, opacity: 0 }} transition={{ duration: 0.3 }}>
              {pop === "really" && (
                <>
                  <h3 className="heading text-[28px] mb-8">
                    Did you <em>really</em> follow us?
                  </h3>
                  <div className="flex justify-center gap-4">
                    <button className="btn" onClick={() => setPop("yes")}>Yes</button>
                    <button className="btn btn-outline" onClick={() => setPop("no")}>No</button>
                  </div>
                </>
              )}
              {pop === "yes" && (
                <>
                  <h3 className="heading text-[28px] mb-3">We don&apos;t believe you.</h3>
                  <p className="text-ink-60 mb-8">But go on, your place counts anyway. Have fun.</p>
                  <button className="btn" disabled={busy} onClick={() => onSubmit("instagram-yes", null)}>Put me on the ladder →</button>
                </>
              )}
              {pop === "no" && (
                <>
                  <h3 className="heading text-[28px] mb-8">Well, go back and follow us then, you rascal.</h3>
                  <button className="btn" onClick={openInstagram}>Open Instagram again ↗</button>
                  <div className="mt-5">
                    <button className="arrow-link text-ink-60" disabled={busy} onClick={() => onSubmit("instagram-no-then-submitted", null)}>Submit anyway</button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
