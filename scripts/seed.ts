/**
 * LOCAL DEVELOPMENT ONLY. Builds a sandbox exhibition: synthetic curves, people, stories, replies and likes,
 * so you can see the design with a full room. Everything is tagged (is_seed, ids prefixed "seed-") and
 * `npm run seed:purge` removes it all. Never run against production.
 */
import { scriptDB } from "./db";
import { STARTER_TOPICS } from "../src/lib/starter";
import { MONTH, YEAR, WEEK } from "../src/lib/time";
import { PEOPLE, STORIES, REPLIES } from "./seed-content";
import type { AgeBand, Gender, NewContribution, Status } from "../src/lib/types";

const N = Number(process.argv[2] ?? 30);

let seedState = 20261217;
function rand() {
  seedState = (seedState * 1664525 + 1013904223) >>> 0;
  return seedState / 4294967296;
}
const rnd = (a: number, b: number) => a + rand() * (b - a);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

function sampleTimes(duration: number, n = 32): number[] {
  const out: number[] = [];
  const k = Math.log1p(duration / 30);
  for (let i = 0; i < n; i++) out.push(Math.round(Math.expm1((i / (n - 1)) * k) * 30));
  out[0] = 0;
  out[n - 1] = duration;
  return out;
}

/** Each topic has its own character: where the wall is, how deep the dip, how fast the click. */
const SHAPES: Record<string, { wall: number; dip: number; speed: number; honeymoon: number; late: number }> = {
  surfing: { wall: 0.38, dip: 32, speed: 0.85, honeymoon: 55, late: 0.05 },
  snowboarding: { wall: 0.22, dip: 28, speed: 1.3, honeymoon: 40, late: 0.02 },
  skateboarding: { wall: 0.45, dip: 24, speed: 0.75, honeymoon: 60, late: 0.08 },
  cooking: { wall: 0.3, dip: 14, speed: 1.0, honeymoon: 35, late: 0.1 },
  "moving-to-a-new-country": { wall: 0.35, dip: 40, speed: 0.9, honeymoon: 75, late: 0.0 },
  sex: { wall: 0.4, dip: 22, speed: 0.8, honeymoon: 50, late: 0.06 },
};

function skillCurve(times: number[], duration: number, speed: number, wall: number, late: number): number[] {
  const k = Math.log1p(duration / 30);
  const w = wall + rnd(-0.08, 0.08);
  const ceiling = rnd(72, 96);
  return times.map((t) => {
    const x = Math.log1p(t / 30) / k;
    const base = ceiling / (1 + Math.exp(-(x - 0.45) * 9 * speed));
    const plateau = x > w && x < w + 0.18 ? -8 * Math.sin(((x - w) / 0.18) * Math.PI) : 0;
    const lateJump = x > 0.8 ? late * 100 * (x - 0.8) / 0.2 : 0;
    return Math.max(0, Math.min(100, base + plateau + lateJump + rnd(-2.5, 2.5)));
  });
}

function feelingCurve(times: number[], skill: number[], honeymoon: number, dip: number, wall: number, status: Status): number[] {
  const n = times.length - 1;
  return times.map((_, i) => {
    const x = i / n;
    const hm = honeymoon * Math.exp(-x * 5);
    const d = -dip * Math.exp(-Math.pow((x - wall) / 0.11, 2));
    const giveUp = status === "stopped" && x > 0.7 ? -25 * (x - 0.7) / 0.3 : 0;
    const v = 28 + hm + d + skill[i] * 0.55 + giveUp + rnd(-5, 5);
    return Math.max(2, Math.min(98, v));
  });
}

async function main() {
  const { db, mode } = await scriptDB();
  if (process.env.VERCEL_ENV === "production") throw new Error("Refusing to seed production.");
  console.log(`Seeding a sandbox exhibition: ${N} curves per topic, ${PEOPLE.length} people, stories and replies (${mode} mode)…`);

  // people
  const userIds: string[] = [];
  for (const [i, p] of PEOPLE.entries()) {
    const id = await ensureUser(mode, i, p.username);
    await db.upsertProfile({ id, username: p.username, display_name: p.name, bio: p.bio, instagram: p.instagram ?? null, link: null, show_details: true });
    userIds.push(id);
  }

  let curves = 0,
    stories = 0,
    likes = 0;
  for (const st of STARTER_TOPICS) {
    const topic = await db.getTopic(st.slug);
    if (!topic) continue;
    const shape = SHAPES[st.slug] ?? SHAPES.cooking;
    const curveOwners: { userId: string | null; duration: number; age: AgeBand }[] = [];

    for (let i = 0; i < N; i++) {
      const duration = Math.round(pick([2 * MONTH, 4 * MONTH, 6 * MONTH, YEAR, YEAR, 2 * YEAR, 3 * YEAR, 5 * YEAR, 8 * YEAR, 15 * YEAR]));
      const age = pick<AgeBand>(["under18", "18-24", "18-24", "25-34", "25-34", "25-34", "35-49", "35-49", "50+"]);
      const speed = (age === "under18" ? 1.3 : age === "50+" ? 0.7 : age === "35-49" ? 0.9 : 1) * shape.speed * rnd(0.8, 1.2);
      const status = pick<Status>(["ongoing", "ongoing", "ongoing", "plateaued", "stopped"]);
      const times = sampleTimes(duration);
      const skill = skillCurve(times, duration, speed, shape.wall, shape.late);
      const feeling = feelingCurve(times, skill, shape.honeymoon, shape.dip * rnd(0.6, 1.4), shape.wall, status);
      // some curves belong to the seeded people, so profiles and "they also drew" have something to show
      const owner = i < userIds.length && rand() < 0.75 ? userIds[(i + STARTER_TOPICS.indexOf(st) * 3) % userIds.length] : null;
      const c: NewContribution = {
        topic_id: topic.id,
        user_id: owner,
        anon_key: owner ? null : `seed-${st.slug}-${i}`,
        duration_days: duration,
        times,
        skill: skill.map((v) => Math.round(v)),
        feeling: feeling.map((v) => Math.round(v)),
        age_band: age,
        gender: pick<Gender>(["woman", "man", "man", "woman", "nonbinary", "na"]),
        prior_experience: rand() < 0.4,
        prior_experience_text: null,
        learned_how: rand() < 0.45 ? "lessons" : "self",
        status,
        email: null,
        funnel: "seed",
        is_seed: true,
      };
      await db.insertContribution(c);
      curveOwners.push({ userId: owner, duration, age });
      curves++;
    }

    // stories pinned where they belong on the curve
    const topicStories = STORIES[st.slug] ?? [];
    const rootIds: string[] = [];
    for (const [j, s] of topicStories.entries()) {
      const author = userIds[(j * 7 + STARTER_TOPICS.indexOf(st)) % userIds.length];
      const person = PEOPLE[userIds.indexOf(author)];
      const t = Math.round(s.at === "wall" ? rnd(2 * MONTH, 5 * MONTH) : s.at === "low" ? rnd(5 * WEEK, 3 * MONTH) : s.at === "start" ? rnd(1, 10) : s.at === "click" ? rnd(6 * MONTH, 1.3 * YEAR) : rnd(2 * YEAR, 6 * YEAR));
      const row = await db.insertStory({ topic_id: topic.id, user_id: author, parent_id: null, t_days: t, text: s.text, author_line: `${person.startedLine} · ${durationWord(t)} in` });
      rootIds.push(row.id);
      stories++;
      const nLikes = Math.floor(rand() * rand() * 14);
      for (let k = 0; k < nLikes; k++) {
        const liker = userIds[(j + k * 3 + 1) % userIds.length];
        if (liker !== author) {
          await db.toggleLike(row.id, liker);
          likes++;
        }
      }
    }
    // replies
    for (const [j, rootId] of rootIds.entries()) {
      if (rand() < 0.45) {
        const rep = pick(REPLIES);
        const author = userIds[(j * 5 + 3) % userIds.length];
        await db.insertStory({ topic_id: topic.id, user_id: author, parent_id: rootId, t_days: 0, text: rep, author_line: null });
        stories++;
      }
    }
  }
  console.log(`Done: ${curves} curves, ${PEOPLE.length} people, ${stories} stories and replies, ${likes} likes. All labelled "sample data". Remove with: npm run seed:purge`);
}

function durationWord(days: number) {
  if (days < 2 * WEEK) return `${Math.max(1, Math.round(days))} days`;
  if (days < 2 * MONTH) return `${Math.round(days / WEEK)} weeks`;
  if (days < YEAR) return `${Math.round(days / MONTH)} months`;
  const y = Math.round(days / YEAR);
  return `${y} ${y === 1 ? "year" : "years"}`;
}

/** Local mode: any id works. Supabase: profiles reference auth.users, so create a throwaway auth user. */
async function ensureUser(mode: "local" | "supabase", i: number, username: string): Promise<string> {
  if (mode === "local") return `seed-user-${i}`;
  const { adminClient } = await import("../src/lib/supabase/admin");
  const email = `seed-${username}@example.invalid`;
  const admin = adminClient();
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email === email);
  if (existing) return existing.id;
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { seed: true } });
  if (error || !data.user) throw error ?? new Error("could not create seed user");
  return data.user.id;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
