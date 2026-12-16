"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteButton({ url, label = "Delete", confirmText, after }: { url: string; label?: string; confirmText: string; after?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="label text-ink-40 hover:text-red"
      disabled={busy}
      onClick={async () => {
        if (!confirm(confirmText)) return;
        setBusy(true);
        const r = await fetch(url, { method: "DELETE" });
        setBusy(false);
        if (r.ok) {
          if (after) window.location.href = after;
          else router.refresh();
        }
      }}
    >
      {label}
    </button>
  );
}
