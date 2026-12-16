import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getDB } from "@/lib/db";
import { slugify } from "@/lib/words";
import { rateLimit } from "@/lib/ratelimit";
import { invalidate } from "@/lib/cache";

export const dynamic = "force-dynamic";

async function createTopic(formData: FormData) {
  "use server";
  const raw = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (raw.length < 2 || raw.length > 60) redirect(`/new?name=${encodeURIComponent(raw)}&err=length`);
  const name = raw.charAt(0).toUpperCase() + raw.slice(1);
  const slug = slugify(name);
  if (!slug) redirect(`/new?err=length`);
  const db = await getDB();
  const existing = (await db.getTopic(slug)) ?? (await db.searchTopics(name)).find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (existing) redirect(`/curve/${existing.slug}`);
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!rateLimit(`topic:${ip}`, 5, 60 * 60 * 1000)) redirect(`/new?name=${encodeURIComponent(name)}&err=rate`);
  const topic = await db.createTopic({ name, slug, created_by_key: ip });
  invalidate("topics:");
  redirect(`/curve/${topic.slug}/draw`);
}

export default async function NewTopic({ searchParams }: { searchParams: Promise<{ name?: string; err?: string }> }) {
  const { name = "", err } = await searchParams;
  return (
    <div className="gutter pt-16 max-w-3xl">
      <div className="label text-ink-60 mb-3">New exhibit</div>
      <h1 className="heading text-[clamp(32px,5vw,64px)] mb-10">What did you learn?</h1>
      <form action={createTopic}>
        <input name="name" className="input input-big" defaultValue={name} placeholder="e.g. Pottery" maxLength={60} autoFocus required />
        <p className="text-ink-60 text-[15px] mt-4 max-w-[48ch]">
          Anything people learn or go through: a sport, a craft, a language, a life thing. Keep it short, like a museum label. We&apos;ll check it isn&apos;t already on the wall.
        </p>
        {err === "length" && <p className="label text-red mt-4">Between 2 and 60 characters, please.</p>}
        {err === "rate" && <p className="label text-red mt-4">That&apos;s a lot of new topics for one hour. Come back a bit later.</p>}
        <button className="btn mt-8">Add it and draw the first curve →</button>
      </form>
    </div>
  );
}
