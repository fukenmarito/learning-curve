import { notFound } from "next/navigation";
import PlaceFlow from "@/components/PlaceFlow";
import { getCurrentUser } from "@/lib/auth";
import { getMarkers } from "@/lib/crowd";
import { getDB } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = await (await getDB()).getTopic(slug);
  return { title: topic ? `Place yourself: ${topic.name.toLowerCase()}` : "Place yourself" };
}

export default async function DrawPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic || topic.hidden) notFound();
  const [user, markers] = await Promise.all([getCurrentUser(), getMarkers(topic.id)]);
  return <PlaceFlow topic={topic} markers={markers} signedIn={!!user} />;
}
