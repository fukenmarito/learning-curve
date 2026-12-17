import type { Placement } from "./types";

/** Placements are the only skill input: one per marker, on a marker of this topic, inside the duration. */
export function cleanPlacements(raw: unknown, markerIds: Set<string>, duration: number): Placement[] | null {
  if (!Array.isArray(raw) || raw.length > 60) return null;
  const seen = new Set<string>();
  const out: Placement[] = [];
  for (const p of raw) {
    const id = String(p?.marker_id ?? "");
    const t = Math.round(Number(p?.t_days));
    if (!markerIds.has(id) || seen.has(id) || Number.isNaN(t) || t < 0 || t > duration + 1) return null;
    seen.add(id);
    out.push({ marker_id: id, t_days: Math.min(t, duration) });
  }
  return out;
}
