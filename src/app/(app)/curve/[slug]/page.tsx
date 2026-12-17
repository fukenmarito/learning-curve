import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Exhibit from "@/components/Exhibit";
import { getCurrentUser } from "@/lib/auth";
import { getCrowd, getMarkers } from "@/lib/crowd";
import { getDB } from "@/lib/db";
import { parseFilters, isEmptyFilters } from "@/lib/filters";
import { relatedTopics, seeds as buildSeeds } from "@/lib/hooks";
import { cached } from "@/lib/cache";
import { AGE_BANDS } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

function toParams(sp: SP) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (Array.isArray(v)) v.forEach((x) => u.append(k, x));
    else if (v != null) u.set(k, v);
  }
  return u;
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }): Promise<Metadata> {
  const { slug } = await params;
  const sp = toParams(await searchParams);
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic) return {};
  const qs = sp.toString();
  return {
    title: topic.name,
    description: topic.description ?? `The ladder for ${topic.name.toLowerCase()}: how long people really took to get there, and what it felt like.`,
    openGraph: { images: [`/api/og/${topic.slug}${qs ? `?${qs}` : ""}`] },
  };
}

export default async function TopicPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const sp = toParams(await searchParams);
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic || topic.hidden) notFound();
  const user = await getCurrentUser();
  const filters = parseFilters(sp);
  const a = parseFilters(sp, "a_");
  const b = parseFilters(sp, "b_");
  const compare = !isEmptyFilters(a) || !isEmptyFilters(b) ? { a, b } : null;
  const [crowd, stories, all, markers] = await Promise.all([getCrowd(topic.id), db.getStories(topic.id, user?.id), db.getContributions(topic.id), getMarkers(topic.id)]);
  const hasSeed = all.some((c) => c.is_seed);
  const openStory = sp.get("story") ? { t: Number(sp.get("t") ?? Math.round(crowd.maxDays / 4)) || 30 } : null;
  const initialT = !openStory && sp.get("t") ? Number(sp.get("t")) || null : null;

  const [byAge, related] = await Promise.all([
    Promise.all(AGE_BANDS.map(async (b) => ({ band: b.value, label: b.label.toLowerCase(), crowd: await getCrowd(topic.id, { age: [b.value] }) }))),
    cached(`related:${topic.id}`, 60_000, async () => {
      const topics = await db.listTopics();
      const others = await Promise.all(topics.filter((t) => t.id !== topic.id && t.count > 0).map(async (t) => ({ topicId: t.id, slug: t.slug, name: t.name, contributions: await db.getContributions(t.id) })));
      return relatedTopics(all, others, topic.id);
    }),
  ]);
  const seeds = buildSeeds({ slug: topic.slug, noun: topic.people_noun ?? "people", crowd, markers, stories, byAge: byAge.map((g) => ({ ...g, label: `started ${g.label}` })), related });

  return (
    <Exhibit
      topic={topic}
      initialCrowd={crowd}
      initialStories={stories}
      markers={markers}
      initialFilters={filters}
      initialCompare={compare}
      signedIn={!!user}
      openStory={openStory}
      hasSeed={hasSeed}
      seeds={seeds}
      initialT={initialT}
    />
  );
}

export function generateViewport() {
  return { themeColor: "#f1ece2" };
}

