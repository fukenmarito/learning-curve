/** Fetch TTFs from Google Fonts for next/og (satori needs TTF/OTF/WOFF). Falls back to the default font. */
const cache = new Map<string, Promise<ArrayBuffer | null>>();

export function googleFont(family: string, weight: number, text?: string): Promise<ArrayBuffer | null> {
  const key = `${family}:${weight}:${text ?? ""}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      (async () => {
        try {
          const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}${text ? `&text=${encodeURIComponent(text)}` : ""}`;
          const css = await (await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1; WOW64; rv:27.0) Gecko/20100101 Firefox/27.0" } })).text();
          const m = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/);
          if (!m) return null;
          return await (await fetch(m[1])).arrayBuffer();
        } catch {
          return null;
        }
      })(),
    );
  }
  return cache.get(key)!;
}
