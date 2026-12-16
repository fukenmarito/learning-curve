import { notFound } from "next/navigation";
import DrawFlow from "@/components/DrawFlow";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = await (await getDB()).getTopic(slug);
  return { title: topic ? `Draw your ${topic.name.toLowerCase()} curve` : "Draw" };
}

export default async function DrawPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic || topic.hidden) notFound();
  const user = await getCurrentUser();
  return <DrawFlow topic={topic} signedIn={!!user} />;
}
