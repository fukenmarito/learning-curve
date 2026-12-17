import { headers } from "next/headers";

const FALLBACK = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** The site's own origin, taken from the request so custom domains just work. Falls back to NEXT_PUBLIC_SITE_URL. */
export async function siteOrigin(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (!host) return FALLBACK;
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  } catch {
    return FALLBACK;
  }
}

/** Same, from a Request (route handlers). */
export function originOf(req: Request): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function hostLabel(origin: string) {
  return origin.replace(/^https?:\/\//, "");
}
