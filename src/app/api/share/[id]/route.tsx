import { ImageResponse } from "next/og";
import { getDB } from "@/lib/db";
import { getCrowd } from "@/lib/crowd";
import { googleFont } from "@/lib/og/fonts";
import { curvePaths } from "@/lib/og/paths";
import { compareReadout } from "@/lib/readout";
import { SKILL_WORDS } from "@/lib/words";

export const runtime = "nodejs";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/^https?:\/\//, "");
const LABEL = { fontFamily: "Label", letterSpacing: 3, textTransform: "uppercase" as const, opacity: 0.6 };

function durationLabel(days: number) {
  const y = Math.round(days / 365.25);
  if (y >= 1) return `${y} ${y === 1 ? "year" : "years"} in`;
  const m = Math.max(1, Math.round(days / 30.4));
  return `${m} ${m === 1 ? "month" : "months"} in`;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fmt = new URL(req.url).searchParams.get("format");
  const format: "story" | "square" | "sticker" = fmt === "square" ? "square" : fmt === "sticker" ? "sticker" : "story";
  const db = await getDB();
  const c = await db.getContribution(id);
  if (!c) return new Response("not found", { status: 404 });
  const topic = await db.getTopicById(c.topic_id);
  if (!topic) return new Response("not found", { status: 404 });
  const crowd = await getCrowd(topic.id);
  const readout = compareReadout(c, crowd, topic.people_noun ?? "people on this curve");

  const W = format === "sticker" ? 960 : 1080;
  const H = format === "square" ? 1080 : format === "sticker" ? 1040 : 1920;
  const pad = format === "sticker" ? 56 : 80;
  const chartW = W - pad * 2;
  const chartH = format === "square" ? 380 : format === "sticker" ? 420 : 720;
  const inset = 24;
  const box = { x: inset, y: inset, w: chartW - inset * 2, h: chartH - inset * 2 };
  const maxDays = Math.max(c.duration_days, crowd.maxDays);
  const p = curvePaths(box, maxDays, crowd.skill, { times: c.times, values: c.skill });

  const [bold, label] = await Promise.all([googleFont("Inter Tight", 800), googleFont("Inter", 500)]);
  const fonts = [bold && { name: "Display", data: bold, weight: 800 as const, style: "normal" as const }, label && { name: "Label", data: label, weight: 500 as const, style: "normal" as const }].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 800 | 500; style: "normal" }[];
  const titleSize = topic.name.length > 14 ? (format === "story" ? 104 : 80) : format === "story" ? 144 : 112;
  const labelSize = format === "story" ? 24 : 20;
  // the sticker sits on top of a photo: a translucent bone card with a hairline, no page chrome
  const bg = format === "sticker" ? "rgba(241,236,226,0.92)" : "#f1ece2";
  const outer = format === "sticker" ? { padding: 24, background: "transparent" } : {};

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", ...outer }}>
      <div style={{ flex: 1, background: bg, color: "#1a1814", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: pad, fontFamily: "Display, Label, sans-serif", border: format === "sticker" ? "2px solid rgba(26,24,20,0.25)" : "none", gap: format === "sticker" ? 28 : 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: labelSize, ...LABEL }}>
          <span>The Learning Curve</span>
          <span>{crowd.count ? `${crowd.count} people` : "Early days"}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: titleSize, fontWeight: 800, letterSpacing: -titleSize * 0.04, lineHeight: 0.95 }}>{topic.name}</div>
          <div style={{ display: "flex", width: 120, height: 6, marginTop: 24, backgroundImage: "linear-gradient(90deg,#e5484d,#f07a1a,#d9a400,#2fa84f,#12a594,#2f6feb,#7b5ce0,#d6409f)" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 28, fontSize: labelSize, marginBottom: 8, ...LABEL }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", width: 28, height: 6, backgroundImage: "linear-gradient(90deg,#e5484d,#d9a400,#12a594,#7b5ce0)" }} />
              <span>Me</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", width: 28, height: 4, background: "#2f6feb", opacity: 0.5 }} />
              <span>The typical path</span>
            </div>
          </div>
          <svg width={chartW} height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
            {SKILL_WORDS.map((wd, i) => {
              const yy = box.y + box.h - (i / (SKILL_WORDS.length - 1)) * box.h;
              return <line key={wd} x1={box.x} x2={box.x + box.w} y1={yy} y2={yy} stroke="#1a1814" strokeOpacity={0.08} />;
            })}
            {p.band && <path d={p.band} fill="#2f6feb" fillOpacity={0.1} />}
            {p.crowd && <path d={p.crowd} fill="none" stroke="#2f6feb" strokeOpacity={0.45} strokeWidth={5} strokeLinecap="round" />}
            {p.mine && <path d={p.mine} fill="none" stroke="#f1ece2" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />}
            {p.mine && <path d={p.mine} fill="none" stroke="url(#spec)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
            <defs>
              <linearGradient id="spec" x1={box.x} x2={box.x + box.w} y1="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#12a594" />
                <stop offset="0.3" stopColor="#d9a400" />
                <stop offset="0.6" stopColor="#12a594" />
                <stop offset="1" stopColor="#7b5ce0" />
              </linearGradient>
            </defs>
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: labelSize, marginTop: 4, ...LABEL }}>
            <span>Day 1</span>
            <span>{durationLabel(c.duration_days)}</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: format === "story" ? 52 : 40, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.1 }}>{`${readout.sentence}.`}</div>
          <div style={{ fontSize: labelSize, ...LABEL }}>{SITE}</div>
        </div>
      </div>
      </div>
    ),
    { width: W, height: H, fonts: fonts.length ? fonts : undefined, headers: { "cache-control": "public, max-age=3600" } },
  );
}
