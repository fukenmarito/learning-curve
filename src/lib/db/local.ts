import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { crowdCurve, mood, sparkline } from "../aggregate";
import { teaser } from "../hooks";
import { LADDERS } from "../ladders";
import { STARTER_TOPICS } from "../starter";
import type { Contribution, Marker, MarkerSeed, MarkerWithStats, Profile, Report, Story, Topic, TopicWithStats } from "../types";
import type { DB } from "./types";

export interface Data {
  topics: Topic[];
  markers: Marker[];
  contributions: Contribution[];
  stories: Omit<Story, "author" | "replies" | "liked_by_me">[];
  likes: { story_id: string; user_id: string }[];
  profiles: Profile[];
  reports: Report[];
}

export interface Store {
  load(): Data;
  save(): void;
}

/** Starter topics and their markers get stable ids, so two fresh server instances agree before the first write. */
export function stableId(key: string) {
  const h = createHash("sha1").update(key).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function markersFromSeeds(topicId: string, slug: string, seeds: MarkerSeed[], seeded = true, proposedBy: string | null = null): Marker[] {
  return seeds.map((m, i) => ({
    id: seeded ? stableId(`marker:${slug}:${m.key}`) : randomUUID(),
    topic_id: topicId,
    key: m.key,
    label: m.label,
    detail: m.detail ?? null,
    tier: m.tier,
    kind: m.kind,
    group: m.group ?? null,
    counts: m.counts ?? true,
    order: i,
    seeded,
    proposed_by: proposedBy,
    created_at: new Date().toISOString(),
  }));
}

function starterTopic(t: (typeof STARTER_TOPICS)[number]): Topic {
  return {
    id: stableId(`topic:${t.slug}`),
    slug: t.slug,
    name: t.name,
    description: t.description,
    category: t.category,
    aliases: t.aliases,
    people_noun: t.people_noun,
    hidden: false,
    report_count: 0,
    created_at: new Date().toISOString(),
  };
}

export function emptyData(): Data {
  const d: Data = { topics: [], markers: [], contributions: [], stories: [], likes: [], profiles: [], reports: [] };
  migrate(d);
  return d;
}

/** Older documents (and fresh ones) get the starter topics, their ladders, and the newer fields. */
export function migrate(d: Data): boolean {
  let changed = false;
  d.markers ??= [];
  for (const st of STARTER_TOPICS) {
    let t = d.topics.find((x) => x.slug === st.slug);
    if (!t) {
      t = starterTopic(st);
      d.topics.push(t);
      changed = true;
    }
    if (!d.markers.some((m) => m.topic_id === t!.id)) {
      d.markers.push(...markersFromSeeds(t.id, st.slug, LADDERS[st.slug] ?? []));
      changed = true;
    }
  }
  for (const c of d.contributions) {
    if (!c.placements) {
      c.placements = [];
      c.intensity ??= null;
      changed = true;
    }
  }
  for (const s of d.stories) {
    if (s.marker_id === undefined) {
      s.marker_id = null;
      changed = true;
    }
  }
  return changed;
}

const FILE = path.join(process.cwd(), "data", "local.json");

/** JSON file on disk. Re-read whenever another bundle (route handler vs page) has written it. */
export const fileStore: Store = (() => {
  let data: Data | null = null;
  let loadedMtime = 0;
  function save() {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(data, null, 1));
    loadedMtime = fs.statSync(FILE).mtimeMs;
  }
  function load(): Data {
    if (fs.existsSync(FILE)) {
      const mtime = fs.statSync(FILE).mtimeMs;
      if (data && mtime === loadedMtime) return data;
      data = JSON.parse(fs.readFileSync(FILE, "utf8")) as Data;
      loadedMtime = mtime;
      if (migrate(data)) save();
    } else {
      data = emptyData();
      save();
    }
    return data!;
  }
  return { load, save };
})();

function now() {
  return new Date().toISOString();
}

function hydrateStory(d: Data, s: Data["stories"][number], viewerId?: string | null): Story {
  const p = d.profiles.find((p) => p.id === s.user_id);
  return {
    ...s,
    author: p ? { username: p.username, display_name: p.display_name, instagram: p.instagram } : null,
    liked_by_me: viewerId ? d.likes.some((l) => l.story_id === s.id && l.user_id === viewerId) : false,
  };
}

function withStats(d: Data, t: Topic): TopicWithStats {
  const cs = d.contributions.filter((c) => c.topic_id === t.id && !c.hidden);
  const markers = d.markers.filter((m) => m.topic_id === t.id);
  const crowd = crowdCurve(cs, undefined, markers.map((m) => m.id));
  return { ...t, count: cs.length, sparkline: sparkline(cs), hook: teaser(crowd, markers, t.people_noun ?? "people", t.slug), mood: mood(cs), markers: markers.length };
}

/** A proposed marker is adopted once three people have placed it. */
export const ADOPT_AT = 3;

function markerStats(d: Data, m: Marker): MarkerWithStats {
  const placed = d.contributions.filter((c) => !c.hidden && c.placements.some((p) => p.marker_id === m.id)).length;
  return { ...m, placed, adopted: m.seeded || placed >= ADOPT_AT };
}

export function makeLocalDB(store: Store): DB {
  const load = () => {
    const d = store.load();
    if (migrate(d)) store.save();
    return d;
  };
  const save = store.save;
  return {
  async listTopics() {
    const d = load();
    return d.topics
      .filter((t) => !t.hidden)
      .map((t) => withStats(d, t))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  },
  async searchTopics(q) {
    const d = load();
    const needle = q.toLowerCase().trim();
    return d.topics
      .filter((t) => !t.hidden && (t.name.toLowerCase().includes(needle) || t.aliases.some((a) => a.toLowerCase().includes(needle))))
      .map((t) => withStats(d, t))
      .slice(0, 20);
  },
  async getTopic(slug) {
    const d = load();
    const s = slug.toLowerCase();
    return d.topics.find((t) => t.slug === s || t.aliases.map((a) => a.toLowerCase()).includes(s)) ?? null;
  },
  async getTopicById(id) {
    return load().topics.find((t) => t.id === id) ?? null;
  },
  async createTopic({ name, slug, markers }) {
    const d = load();
    const t: Topic = {
      id: randomUUID(),
      slug,
      name,
      description: null,
      category: null,
      aliases: [],
      people_noun: null,
      hidden: false,
      report_count: 0,
      created_at: now(),
    };
    d.topics.push(t);
    if (markers?.length) d.markers.push(...markersFromSeeds(t.id, slug, markers, true));
    save();
    return t;
  },

  async getMarkers(topicId) {
    const d = load();
    return d.markers
      .filter((m) => m.topic_id === topicId)
      .map((m) => markerStats(d, m))
      .sort((a, b) => a.tier - b.tier || a.order - b.order);
  },
  async proposeMarker(m) {
    const d = load();
    const order = d.markers.filter((x) => x.topic_id === m.topic_id).length;
    const row: Marker = { id: randomUUID(), topic_id: m.topic_id, key: `p-${order}`, label: m.label, detail: m.detail, tier: m.tier, kind: m.kind, group: null, counts: true, order, seeded: false, proposed_by: m.proposed_by, created_at: now() };
    d.markers.push(row);
    save();
    return row;
  },

  async getContributions(topicId) {
    return load().contributions.filter((c) => c.topic_id === topicId && !c.hidden);
  },
  async getContribution(id) {
    return load().contributions.find((c) => c.id === id) ?? null;
  },
  async insertContribution(c) {
    const d = load();
    const row: Contribution = { ...c, is_seed: c.is_seed ?? false, id: randomUUID(), hidden: false, created_at: now() };
    d.contributions.push(row);
    save();
    return row;
  },
  async hasAnonContribution(topicId, anonKey) {
    return load().contributions.some((c) => c.topic_id === topicId && c.anon_key === anonKey);
  },
  async getUserContributionForTopic(topicId, userId) {
    return load().contributions.find((c) => c.topic_id === topicId && c.user_id === userId) ?? null;
  },
  async deleteContribution(id, userId) {
    const d = load();
    const before = d.contributions.length;
    d.contributions = d.contributions.filter((c) => !(c.id === id && c.user_id === userId));
    save();
    return d.contributions.length < before;
  },
  async listUserContributions(userId) {
    const d = load();
    return d.contributions
      .filter((c) => c.user_id === userId)
      .map((c) => ({ ...c, topic: d.topics.find((t) => t.id === c.topic_id)! }))
      .filter((c) => c.topic);
  },

  async getStories(topicId, viewerId) {
    const d = load();
    const rows = d.stories.filter((s) => s.topic_id === topicId && !s.hidden).map((s) => hydrateStory(d, s, viewerId));
    const roots = rows.filter((s) => !s.parent_id).sort((a, b) => b.likes_count - a.likes_count || a.created_at.localeCompare(b.created_at));
    for (const r of roots) r.replies = rows.filter((s) => s.parent_id === r.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    return roots;
  },
  async getStory(id) {
    const d = load();
    const s = d.stories.find((s) => s.id === id);
    return s ? hydrateStory(d, s) : null;
  },
  async insertStory(s) {
    const d = load();
    const row = { ...s, id: randomUUID(), likes_count: 0, hidden: false, report_count: 0, created_at: now() };
    d.stories.push(row);
    save();
    return hydrateStory(d, row);
  },
  async deleteStory(id, userId) {
    const d = load();
    const before = d.stories.length;
    d.stories = d.stories.filter((s) => !((s.id === id || s.parent_id === id) && (s.user_id === userId || d.stories.find((p) => p.id === s.parent_id)?.user_id === userId)));
    save();
    return d.stories.length < before;
  },
  async toggleLike(storyId, userId) {
    const d = load();
    const s = d.stories.find((s) => s.id === storyId);
    if (!s) throw new Error("not found");
    const i = d.likes.findIndex((l) => l.story_id === storyId && l.user_id === userId);
    if (i >= 0) {
      d.likes.splice(i, 1);
      s.likes_count = Math.max(0, s.likes_count - 1);
    } else {
      d.likes.push({ story_id: storyId, user_id: userId });
      s.likes_count++;
    }
    save();
    return { liked: i < 0, likes_count: s.likes_count };
  },
  async listUserStories(userId) {
    const d = load();
    return d.stories
      .filter((s) => s.user_id === userId && !s.hidden)
      .map((s) => ({ ...hydrateStory(d, s), topic: d.topics.find((t) => t.id === s.topic_id)! }))
      .filter((s) => s.topic);
  },

  async getProfile(userId) {
    return load().profiles.find((p) => p.id === userId) ?? null;
  },
  async getProfileByUsername(username) {
    return load().profiles.find((p) => p.username.toLowerCase() === username.toLowerCase()) ?? null;
  },
  async upsertProfile(p) {
    const d = load();
    const i = d.profiles.findIndex((x) => x.id === p.id);
    const row: Profile = { ...p, created_at: i >= 0 ? d.profiles[i].created_at : now() };
    if (i >= 0) d.profiles[i] = row;
    else d.profiles.push(row);
    save();
    return row;
  },
  async deleteAccount(userId) {
    const d = load();
    d.profiles = d.profiles.filter((p) => p.id !== userId);
    d.contributions = d.contributions.filter((c) => c.user_id !== userId);
    d.stories = d.stories.filter((s) => s.user_id !== userId);
    d.likes = d.likes.filter((l) => l.user_id !== userId);
    save();
  },

  async report(targetType, targetId, reporterKey, reason) {
    const d = load();
    if (!d.reports.some((r) => r.target_type === targetType && r.target_id === targetId && r.reporter_key === reporterKey)) {
      d.reports.push({ id: randomUUID(), target_type: targetType, target_id: targetId, reason, reporter_key: reporterKey, created_at: now() });
    }
    const count = d.reports.filter((r) => r.target_type === targetType && r.target_id === targetId).length;
    const target = targetType === "topic" ? d.topics.find((t) => t.id === targetId) : d.stories.find((s) => s.id === targetId);
    if (target) {
      target.report_count = count;
      if (count >= 3) target.hidden = true;
    }
    save();
    return { report_count: count, hidden: target?.hidden ?? false };
  },
  async adminListReported() {
    const d = load();
    return {
      topics: d.topics.filter((t) => t.report_count > 0 || t.hidden),
      stories: d.stories.filter((s) => s.report_count > 0 || s.hidden).map((s) => hydrateStory(d, s)),
    };
  },
  async adminSetHidden(type, id, hidden) {
    const d = load();
    const target = type === "topic" ? d.topics.find((t) => t.id === id) : d.stories.find((s) => s.id === id);
    if (target) {
      target.hidden = hidden;
      if (!hidden) {
        target.report_count = 0;
        d.reports = d.reports.filter((r) => !(r.target_type === type && r.target_id === id));
      }
    }
    save();
  },
  async adminDelete(type, id) {
    const d = load();
    if (type === "topic") {
      d.topics = d.topics.filter((t) => t.id !== id);
      d.markers = d.markers.filter((m) => m.topic_id !== id);
      d.contributions = d.contributions.filter((c) => c.topic_id !== id);
      d.stories = d.stories.filter((s) => s.topic_id !== id);
    } else {
      d.stories = d.stories.filter((s) => s.id !== id && s.parent_id !== id);
    }
    save();
  },
  async adminMergeTopics(fromId, intoId) {
    const d = load();
    const from = d.topics.find((t) => t.id === fromId);
    const into = d.topics.find((t) => t.id === intoId);
    if (!from || !into || from.id === into.id) return;
    for (const c of d.contributions) if (c.topic_id === fromId) c.topic_id = intoId;
    for (const s of d.stories) if (s.topic_id === fromId) s.topic_id = intoId;
    for (const m of d.markers) if (m.topic_id === fromId) m.topic_id = intoId;
    into.aliases = Array.from(new Set([...into.aliases, from.slug, from.name, ...from.aliases]));
    d.topics = d.topics.filter((t) => t.id !== fromId);
    save();
  },
  async adminListTopics() {
    return load().topics.slice().sort((a, b) => a.name.localeCompare(b.name));
  },
  async purgeSeed() {
    const d = load();
    const before = d.contributions.length;
    d.contributions = d.contributions.filter((c) => !c.is_seed);
    const seedUsers = new Set(d.profiles.filter((p) => p.id.startsWith("seed-user-")).map((p) => p.id));
    const seedStories = new Set(d.stories.filter((s) => seedUsers.has(s.user_id)).map((s) => s.id));
    d.stories = d.stories.filter((s) => !seedStories.has(s.id) && !(s.parent_id && seedStories.has(s.parent_id)));
    d.likes = d.likes.filter((l) => !seedUsers.has(l.user_id) && !seedStories.has(l.story_id));
    d.profiles = d.profiles.filter((p) => !seedUsers.has(p.id));
    save();
    return before - d.contributions.length;
  },
};
}

export const localDB: DB = makeLocalDB(fileStore);
