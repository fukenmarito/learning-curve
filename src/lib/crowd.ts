import "server-only";
import { crowdCurve } from "./aggregate";
import { cached, invalidate } from "./cache";
import { getDB } from "./db";
import { filtersKey } from "./filters";
import type { CrowdCurve, Filters } from "./types";

const TTL = 60_000;

export async function getCrowd(topicId: string, filters?: Filters): Promise<CrowdCurve> {
  const key = `crowd:${topicId}:${filtersKey(filters)}`;
  return cached(key, TTL, async () => {
    const db = await getDB();
    const [cs, markers] = await Promise.all([db.getContributions(topicId), db.getMarkers(topicId)]);
    return crowdCurve(cs, filters, markers.map((m) => m.id));
  });
}

export function invalidateTopic(topicId: string) {
  invalidate(`crowd:${topicId}`);
  invalidate(`markers:${topicId}`);
  invalidate("topics:");
}

export async function getMarkers(topicId: string) {
  return cached(`markers:${topicId}`, TTL, async () => (await getDB()).getMarkers(topicId));
}
