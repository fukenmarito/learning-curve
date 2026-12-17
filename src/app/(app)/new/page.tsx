import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getDB } from "@/lib/db";
import { slugify } from "@/lib/words";
import { rateLimit } from "@/lib/ratelimit";
import { invalidate } from "@/lib/cache";
import { LADDER_PROMPTS } from "@/lib/ladders";
import { TIERS, type MarkerSeed } from "@/lib/types";

export const dynamic = "force-dynamic";

async function createTopic(formData: FormData) {
  "use server";
  const raw = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (raw.length < 2 || raw.length > 60) redirect(`/new?name=${encodeURIComponent(raw)}&err=length`);
  const name = raw.charAt(0).toUpperCase() + raw.slice(1);
  const slug = slugify(name);
  if (!slug) redirect(`/new?err=length`);
  // the ladder: one marker per line, per tier
  const markers: MarkerSeed[] = [];
  const seen = new Set<string>();
  for (let tier = 0; tier < 5; tier++) {
    const lines = String(formData.get(`tier${tier}`) ?? "")
      .split("\n")
      .map((l) => l.trim().replace(/\s+/g, " ").slice(0, 80))
      .filter((l) => l.length >= 3);
    for (const label of lines) {
      let key = slugify(label).slice(0, 40) || `m${markers.length}`;
      while (seen.has(key)) key += "-";
      seen.add(key);
      markers.push({ key, label: label.charAt(0).toUpperCase() + label.slice(1), tier, kind: "did" });
    }
  }
  if (markers.length < 3) redirect(`/new?name=${encodeURIComponent(name)}&err=ladder`);
  if (markers.length > 24) redirect(`/new?name=${encodeURIComponent(name)}&err=toomany`);
  const db = await getDB();
  const existing = (await db.getTopic(slug)) ?? (await db.searchTopics(name)).find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (existing) redirect(`/curve/${existing.slug}`);
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!rateLimit(`topic:${ip}`, 5, 60 * 60 * 1000)) redirect(`/new?name=${encodeURIComponent(name)}&err=rate`);
  const topic = await db.createTopic({ name, slug, created_by_key: ip, markers });
  invalidate("topics:");
  redirect(`/curve/${topic.slug}/draw`);
}

export default async function NewTopic({ searchParams }: { searchParams: Promise<{ name?: string; err?: string }> }) {
  const { name = "", err } = await searchParams;
  return (
    <div className="gutter pt-16 max-w-3xl">
      <div className="label text-ink-60 mb-3">New room</div>
      <h1 className="heading text-[clamp(32px,5vw,64px)] mb-10">What did you learn?</h1>
      <form action={createTopic}>
        <input name="name" className="input input-big" defaultValue={name} placeholder="e.g. Pottery" maxLength={60} autoFocus required />
        <p className="text-ink-60 text-[15px] mt-4 max-w-[48ch]">
          Anything people learn or go through: a sport, a craft, a language, a life thing. Keep it short, like a museum label. We&apos;ll check it isn&apos;t already on the wall.
        </p>

        <div className="mt-14">
          <div className="label text-ink-60 mb-2">Its ladder</div>
          <h2 className="heading text-[clamp(22px,3vw,34px)] mb-3">What are the markers?</h2>
          <p className="text-ink-60 text-[15px] mb-8 max-w-[52ch]">
            Not lesson steps. The things people in that world actually say to size each other up: got barreled, sub-3 marathon, fed six people on time. One per line, three at least. Others can propose more later, and a marker joins the ladder once three people place it.
          </p>
          <div className="hair-t">
            {TIERS.map((w, i) => (
              <div key={w} className="grid sm:grid-cols-[200px_1fr] gap-x-6 gap-y-2 py-5 hair-b">
                <div>
                  <div className="label">{["0", "I", "II", "III", "IV"][i]} · {w}</div>
                  <div className="text-[13px] text-ink-60 mt-1 max-w-[26ch]">{LADDER_PROMPTS[i]}</div>
                </div>
                <textarea name={`tier${i}`} className="input !text-[16px]" rows={2} maxLength={400} placeholder={i === 0 ? "Centred a lump of clay\nPulled a wall" : i === 4 ? "Sold a piece\nTaught a class" : ""} />
              </div>
            ))}
          </div>
        </div>

        {err === "length" && <p className="label text-red mt-6">Between 2 and 60 characters for the name, please.</p>}
        {err === "ladder" && <p className="label text-red mt-6">Give the ladder at least three markers.</p>}
        {err === "toomany" && <p className="label text-red mt-6">That&apos;s a lot of markers. Keep it to 24 or fewer; others can propose more.</p>}
        {err === "rate" && <p className="label text-red mt-6">That&apos;s a lot of new rooms for one hour. Come back a bit later.</p>}
        <button className="btn mt-10">Open the room and place yourself first →</button>
      </form>
    </div>
  );
}
