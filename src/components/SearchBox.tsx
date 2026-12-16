"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TopicWithStats } from "@/lib/types";
import { peopleLine } from "@/lib/words";

export default function SearchBox({ big = true, autoFocus = false }: { big?: boolean; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<TopicWithStats[] | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const needle = q.trim();
    if (!needle) return;
    timer.current = setTimeout(async () => {
      const r = await fetch(`/api/topics?q=${encodeURIComponent(needle)}`);
      if (r.ok) setResults(await r.json());
    }, 180);
  }, [q]);

  const exact = results?.find((t) => t.name.toLowerCase() === q.trim().toLowerCase() || t.aliases.some((a) => a.toLowerCase() === q.trim().toLowerCase()));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (exact) router.push(`/curve/${exact.slug}`);
    else if (results && results.length) router.push(`/curve/${results[0].slug}`);
    else if (q.trim()) router.push(`/new?name=${encodeURIComponent(q.trim())}`);
  }

  return (
    <form onSubmit={submit} className="relative" role="search">
      <input
        id="search"
        className={`input ${big ? "input-big" : ""}`}
        placeholder="What do you want to learn?"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQ(e.target.value);
          if (!e.target.value.trim()) setResults(null);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        autoComplete="off"
        aria-label="Search topics"
      />
      {open && q.trim() && results && (
        <div className="absolute left-0 right-0 top-full card z-30 max-h-80 overflow-auto">
          {results.length === 0 ? (
            <Link href={`/new?name=${encodeURIComponent(q.trim())}`} className="block px-5 py-4">
              <div className="heading text-[18px]">Nobody&apos;s drawn this one yet.</div>
              <div className="arrow-link mt-1 inline-block">Be the first →</div>
            </Link>
          ) : (
            results.map((t) => (
              <Link key={t.id} href={`/curve/${t.slug}`} className="flex items-baseline justify-between px-5 py-3 hair-b last:border-b-0 hover:bg-faint">
                <span className="heading text-[18px]">{t.name}</span>
                <span className="label text-ink-60">{peopleLine(t.count)}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </form>
  );
}
