import { ImageResponse } from "next/og";
import { getDB } from "@/lib/db";
import { getCrowd } from "@/lib/crowd";
import { describeFilters, isEmptyFilters, parseFilters } from "@/lib/filters";
import { googleFont } from "@/lib/og/fonts";
import { curvePaths } from "@/lib/og/paths";

export const runtime = "nodejs";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/^https?:\/\//, "");
const LABEL = { fontFamily: "Label", letterSpacing: 2.5, textTransform: "uppercase" as const, opacity: 0.6 };

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sp = new URL(req.url).searchParams;
  const db = await getDB();
  const topic = await db.getTopic(slug);
  if (!topic) return new Response("not found", { status: 404 });
  const filters = parseFilters(sp);
  const a = parseFilters(sp, "a_");
  const b = parseFilters(sp, "b_");
  const compare = !isEmptyFilters(a) || !isEmptyFilters(b);
  const [crowd, crowdA, crowdB] = await Promise.all([getCrowd(topic.id, filters), compare ? getCrowd(topic.id, a) : null, compare ? getCrowd(topic.id, b) : null]);

  const W = 1200,
    H = 630,
    pad = 64;
  const chartW = W - pad * 2 - 460 - 40;
  const chartH = H - pad * 2 - 40;
  const box = { x: 8, y: 8, w: chartW - 16, h: chartH - 16 };
  const maxDays = Math.max(crowd.maxDays, crowdA?.maxDays ?? 0, crowdB?.maxDays ?? 0, 30);
  const main = curvePaths(box, maxDays, crowd.skill);
  const pa = crowdA ? curvePaths(box, maxDays, crowdA.skill) : null;
  const pb = crowdB ? curvePaths(box, maxDays, crowdB.skill) : null;
  const sub = compare ? `${describeFilters(a)} vs ${describeFilters(b)}` : isEmptyFilters(filters) ? `${crowd.count} people drew how it really went` : `${describeFilters(filters)} · ${crowd.count} people`;

  const [bold, label] = await Promise.all([googleFont("Inter Tight", 800), googleFont("Inter", 500)]);
  const fonts = [bold && { name: "Display", data: bold, weight: 800 as const, style: "normal" as const }, label && { name: "Label", data: label, weight: 500 as const, style: "normal" as const }].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 800 | 500; style: "normal" }[];
  const size = topic.name.length > 16 ? 64 : 96;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, background: "#f1ece2", color: "#1a1814", display: "flex", padding: pad, gap: 40, fontFamily: "Display, Label, sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 460 }}>
          <div style={{ fontSize: 18, ...LABEL }}>The Learning Curve</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: size, fontWeight: 800, letterSpacing: -size * 0.04, lineHeight: 0.95 }}>{topic.name}</div>
            <div style={{ display: "flex", width: 72, height: 4, marginTop: 20, backgroundImage: "linear-gradient(90deg,#e5484d,#f07a1a,#d9a400,#2fa84f,#12a594,#2f6feb,#7b5ce0,#d6409f)" }} />
            <div style={{ marginTop: 20, fontFamily: "Label", fontSize: 20, opacity: 0.7, lineHeight: 1.3 }}>{sub}</div>
          </div>
          <div style={{ fontSize: 18, ...LABEL }}>{SITE}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: chartW }}>
          <svg width={chartW} height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
            <line x1={box.x} x2={box.x + box.w} y1={box.y + box.h} y2={box.y + box.h} stroke="#1a1814" strokeOpacity={0.2} />
            <line x1={box.x} x2={box.x} y1={box.y} y2={box.y + box.h} stroke="#1a1814" strokeOpacity={0.2} />
            {!compare && main.band && <path d={main.band} fill="#2f6feb" fillOpacity={0.12} />}
            {!compare && main.crowd && <path d={main.crowd} fill="none" stroke="#2f6feb" strokeWidth={4} strokeLinecap="round" />}
            {pa?.crowd && <path d={pa.crowd} fill="none" stroke="#12a594" strokeWidth={4} strokeLinecap="round" />}
            {pb?.crowd && <path d={pb.crowd} fill="none" stroke="#d6409f" strokeWidth={4} strokeLinecap="round" />}
            {!compare && !main.crowd && crowd.individuals?.map((c, i) => <path key={i} d={curvePaths(box, maxDays, [], { times: c.times, values: c.skill }).mine} fill="none" stroke="#2f6feb" strokeOpacity={0.3} strokeWidth={2} />)}
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, marginTop: 12, ...LABEL }}>
            <span>Just started</span>
            <span>{crowd.skill.length || compare ? "The typical path" : "Early days"}</span>
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: fonts.length ? fonts : undefined, headers: { "cache-control": "public, max-age=600" } },
  );
}
