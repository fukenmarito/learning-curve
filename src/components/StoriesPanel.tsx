"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { anonKey } from "@/lib/anon";
import { formatDays, readoutTime } from "@/lib/time";
import type { MarkerWithStats, Story } from "@/lib/types";

interface Props {
  topicId: string;
  topicSlug: string;
  stories: Story[];
  markers: MarkerWithStats[];
  onChange: (stories: Story[]) => void;
  scrubT: number | null;
  activeMarker: string | null;
  maxDays: number;
  signedIn: boolean;
  composeOpen: boolean;
  setComposeOpen: (v: boolean) => void;
  composeT: number;
  setComposeT: (t: number) => void;
  composeMarker: string | null;
  setComposeMarker: (id: string | null) => void;
}

function tToU(t: number, max: number) {
  return Math.log1p(t / 30) / Math.log1p(max / 30);
}
function uToT(u: number, max: number) {
  return Math.round(Math.expm1(u * Math.log1p(max / 30)) * 30);
}

export default function StoriesPanel({ topicId, topicSlug, stories, markers, onChange, scrubT, activeMarker, maxDays, signedIn, composeOpen, setComposeOpen, composeT, setComposeT, composeMarker, setComposeMarker }: Props) {
  const router = useRouter();
  const markerName = (id: string | null) => (id ? markers.find((m) => m.id === id)?.label ?? null : null);
  const near = activeMarker
    ? stories.filter((s) => s.marker_id === activeMarker || (scrubT != null && Math.abs(Math.log1p(s.t_days / 30) - Math.log1p(scrubT / 30)) < 0.4))
    : scrubT == null
      ? stories
      : stories.filter((s) => Math.abs(Math.log1p(s.t_days / 30) - Math.log1p(scrubT / 30)) < 0.4);
  const list = near.slice().sort((a, b) => (activeMarker ? Number(b.marker_id === activeMarker) - Number(a.marker_id === activeMarker) : 0) || b.likes_count - a.likes_count);

  async function post(text: string, parent_id: string | null, t_days: number, marker_id: string | null) {
    const r = await fetch("/api/stories", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic_id: topicId, text, parent_id, t_days, marker_id }) });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.error ?? "Could not post");
    }
    const s: Story = await r.json();
    if (parent_id) onChange(stories.map((x) => (x.id === parent_id ? { ...x, replies: [...(x.replies ?? []), s] } : x)));
    else onChange([{ ...s, replies: [] }, ...stories]);
  }

  async function like(s: Story) {
    const r = await fetch(`/api/stories/${s.id}/like`, { method: "POST" });
    if (r.status === 401) {
      router.push(`/sign-in?next=/curve/${topicSlug}`);
      return;
    }
    if (!r.ok) return;
    const { liked, likes_count } = await r.json();
    const patch = (x: Story): Story => (x.id === s.id ? { ...x, liked_by_me: liked, likes_count } : { ...x, replies: x.replies?.map(patch) });
    onChange(stories.map(patch));
  }

  async function report(s: Story) {
    if (!confirm("Report this story? Three reports hide it until someone looks at it.")) return;
    await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target_type: "story", target_id: s.id, reporter_key: anonKey() }) });
    alert("Thanks. We'll take a look.");
  }

  async function remove(s: Story) {
    if (!confirm("Delete this story?")) return;
    const r = await fetch(`/api/stories/${s.id}`, { method: "DELETE" });
    if (r.ok) onChange(stories.filter((x) => x.id !== s.id).map((x) => ({ ...x, replies: x.replies?.filter((y) => y.id !== s.id) })));
  }

  return (
    <aside className="flex flex-col h-full">
      <div className="flex items-baseline justify-between mb-4">
        <div className="label text-ink-60">
          {activeMarker ? `${near.length} around “${markerName(activeMarker)}”` : scrubT == null ? `${stories.length} ${stories.length === 1 ? "story" : "stories"} in this room` : `${near.length} near ${readoutTime(scrubT).toLowerCase()}`}
        </div>
        {!composeOpen && (
          <button className="arrow-link" onClick={() => setComposeOpen(true)}>Leave a story →</button>
        )}
      </div>

      {composeOpen && (
        <Compose
          signedIn={signedIn}
          topicSlug={topicSlug}
          maxDays={maxDays}
          markers={markers}
          t={composeT}
          setT={setComposeT}
          marker={composeMarker}
          setMarker={setComposeMarker}
          onCancel={() => setComposeOpen(false)}
          onSubmit={async (text) => {
            await post(text, null, composeT, composeMarker);
            setComposeOpen(false);
          }}
        />
      )}

      <div className="overflow-auto flex-1 -mr-2 pr-2">
        {list.length === 0 && (
          <p className="text-ink-60 text-[15px] py-4">
            {stories.length === 0 ? "No stories yet. Be the first to pin one to a marker." : "Nothing pinned right here. Slide along the curve, or pick a marker."}
          </p>
        )}
        {list.map((s) => (
          <StoryItem key={s.id} s={s} markerName={markerName(s.marker_id)} onLike={like} onReport={report} onDelete={remove} onReply={(text) => post(text, s.id, s.t_days, s.marker_id)} signedIn={signedIn} topicSlug={topicSlug} />
        ))}
      </div>
    </aside>
  );
}

function StoryItem({ s, markerName, onLike, onReport, onDelete, onReply, signedIn, topicSlug }: { s: Story; markerName: string | null; onLike: (s: Story) => void; onReport: (s: Story) => void; onDelete: (s: Story) => void; onReply: (text: string) => Promise<void>; signedIn: boolean; topicSlug: string }) {
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="hair-t py-4">
      <div className="label text-ink-60 flex flex-wrap gap-x-2">
        {s.author ? (
          <Link href={`/u/${s.author.username}`} className="text-ink hover:underline">{s.author.display_name}</Link>
        ) : (
          <span>Someone</span>
        )}
        {s.author_line && <span>· {s.author_line}</span>}
        <span>· {readoutTime(s.t_days)}</span>
      </div>
      {markerName && <div className="label text-data mt-1">▲ {markerName}</div>}
      <p className="mt-2 text-[16px] leading-relaxed">{s.text}</p>
      <div className="mt-2 flex items-center gap-4">
        <button className="label flex items-center gap-1 hover:opacity-60" onClick={() => onLike(s)} aria-pressed={s.liked_by_me}>
          <span>{s.liked_by_me ? "♥" : "♡"}</span>
          <span className="num">{s.likes_count}</span>
        </button>
        {signedIn ? (
          <button className="label hover:opacity-60" onClick={() => setReplying(!replying)}>Reply</button>
        ) : (
          <Link href={`/sign-in?next=/curve/${topicSlug}`} className="label hover:opacity-60">Reply</Link>
        )}
        <button className="label text-ink-40 hover:text-ink" onClick={() => onReport(s)}>Report</button>
        {s.liked_by_me !== undefined && signedIn && (
          <button className="label text-ink-40 hover:text-ink ml-auto" onClick={() => onDelete(s)} title="Delete, if it's yours">Delete</button>
        )}
      </div>
      {replying && (
        <form
          className="mt-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            setBusy(true);
            try {
              await onReply(text.trim());
              setText("");
              setReplying(false);
            } catch (err) {
              alert((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <textarea className="input text-[15px]" rows={2} maxLength={600} placeholder="Reply…" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex gap-3 mt-2">
            <button className="btn btn-sm" disabled={busy}>Post reply</button>
            <button type="button" className="arrow-link" onClick={() => setReplying(false)}>Cancel</button>
          </div>
        </form>
      )}
      {s.replies?.map((r) => (
        <div key={r.id} className="mt-4 ml-5 pl-4 border-l border-hair">
          <div className="label text-ink-60">
            {r.author ? <Link href={`/u/${r.author.username}`} className="text-ink hover:underline">{r.author.display_name}</Link> : "Someone"}
          </div>
          <p className="mt-1 text-[15px]">{r.text}</p>
          <div className="mt-1 flex gap-4">
            <button className="label flex items-center gap-1 hover:opacity-60" onClick={() => onLike(r)}>
              <span>{r.liked_by_me ? "♥" : "♡"}</span>
              <span className="num">{r.likes_count}</span>
            </button>
            <button className="label text-ink-40 hover:text-ink" onClick={() => onReport(r)}>Report</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Compose({ signedIn, topicSlug, maxDays, markers, t, setT, marker, setMarker, onCancel, onSubmit }: { signedIn: boolean; topicSlug: string; maxDays: number; markers: MarkerWithStats[]; t: number; setT: (t: number) => void; marker: string | null; setMarker: (id: string | null) => void; onCancel: () => void; onSubmit: (text: string) => Promise<void> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  if (!signedIn) {
    return (
      <div className="card p-5 mb-4">
        <div className="heading text-[18px] mb-1">Stories need a name on them.</div>
        <p className="text-[15px] text-ink-60 mb-3">Sign in so people can find you. Drawing a curve never needs an account.</p>
        <Link href={`/sign-in?next=/curve/${topicSlug}?story=1`} className="btn btn-sm">Sign in →</Link>
        <button className="arrow-link ml-4" onClick={onCancel}>Not now</button>
      </div>
    );
  }
  return (
    <form
      className="card p-5 mb-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        try {
          await onSubmit(text.trim());
          setText("");
        } catch (err) {
          alert((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="label text-ink-60 mb-2">Which marker is this about? · optional</div>
      <select className="input !text-[15px] mb-4" value={marker ?? ""} onChange={(e) => setMarker(e.target.value || null)}>
        <option value="">Just a moment in time</option>
        {markers.filter((m) => m.adopted).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
      <div className="label text-ink-60 mb-2">When? · <span className="text-ink">{formatDays(t)} in</span></div>
      <input type="range" min={0} max={1000} value={Math.round(tToU(t, maxDays) * 1000)} onChange={(e) => setT(uToT(Number(e.target.value) / 1000, maxDays))} className="w-full accent-ink mb-4" />
      <textarea className="input text-[16px]" rows={3} maxLength={600} placeholder="What was that day like? e.g. the first barrel: two seconds, then a year of chasing it" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
      <div className="flex items-center gap-4 mt-3">
        <button className="btn btn-sm" disabled={busy || !text.trim()}>Pin it</button>
        <button type="button" className="arrow-link" onClick={onCancel}>Cancel</button>
        <span className="label text-ink-40 ml-auto num">{text.length}/600</span>
      </div>
    </form>
  );
}
