import { adminClient } from "../supabase/admin";
import { crowdCurve, mood, sparkline } from "../aggregate";
import { teaser } from "../hooks";
import { markersFromSeeds, ADOPT_AT } from "./local";
import type { Contribution, Marker, MarkerWithStats, Profile, Story, Topic, TopicWithStats } from "../types";
import type { DB } from "./types";

type StoryRow = Omit<Story, "author" | "replies" | "liked_by_me"> & {
  profiles?: { username: string; display_name: string; instagram: string | null } | null;
};

function toStory(r: StoryRow, likedIds?: Set<string>): Story {
  const { profiles, ...rest } = r;
  return {
    ...rest,
    author: profiles ? { username: profiles.username, display_name: profiles.display_name, instagram: profiles.instagram } : null,
    liked_by_me: likedIds ? likedIds.has(r.id) : false,
  };
}

const STORY_SELECT = "*, profiles:user_id(username, display_name, instagram)";

async function statsFor(topics: Topic[]): Promise<TopicWithStats[]> {
  if (!topics.length) return [];
  const sb = adminClient();
  const ids = topics.map((t) => t.id);
  const [{ data }, { data: mk }] = await Promise.all([
    sb.from("contributions").select("topic_id, duration_days, times, skill, feeling, placements, hidden").in("topic_id", ids).eq("hidden", false),
    sb.from("markers").select("*").in("topic_id", ids),
  ]);
  const by = new Map<string, Contribution[]>();
  for (const c of (data ?? []) as Contribution[]) {
    const arr = by.get(c.topic_id) ?? [];
    arr.push(c);
    by.set(c.topic_id, arr);
  }
  const markersBy = new Map<string, Marker[]>();
  for (const m of (mk ?? []) as Marker[]) {
    const arr = markersBy.get(m.topic_id) ?? [];
    arr.push(m);
    markersBy.set(m.topic_id, arr);
  }
  return topics.map((t) => {
    const cs = by.get(t.id) ?? [];
    const markers = markersBy.get(t.id) ?? [];
    const crowd = crowdCurve(cs, undefined, markers.map((m) => m.id));
    return { ...t, count: cs.length, sparkline: sparkline(cs), hook: teaser(crowd, markers, t.people_noun ?? "people", t.slug), mood: mood(cs), markers: markers.length };
  });
}

export const supabaseDB: DB = {
  async listTopics() {
    const { data, error } = await adminClient().from("topics").select("*").eq("hidden", false);
    if (error) throw error;
    const out = await statsFor(data as Topic[]);
    return out.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  },
  async searchTopics(q) {
    const needle = q.trim();
    const { data, error } = await adminClient()
      .from("topics")
      .select("*")
      .eq("hidden", false)
      .or(`name.ilike.%${needle.replace(/[%,]/g, "")}%,aliases.cs.{${needle.replace(/[{},"]/g, "")}}`)
      .limit(20);
    if (error) throw error;
    return statsFor(data as Topic[]);
  },
  async getTopic(slug) {
    const sb = adminClient();
    const s = slug.toLowerCase();
    const { data } = await sb.from("topics").select("*").eq("slug", s).maybeSingle();
    if (data) return data as Topic;
    const { data: byAlias } = await sb.from("topics").select("*").contains("aliases", [s]).limit(1);
    return (byAlias?.[0] as Topic) ?? null;
  },
  async getTopicById(id) {
    const { data } = await adminClient().from("topics").select("*").eq("id", id).maybeSingle();
    return (data as Topic) ?? null;
  },
  async createTopic({ name, slug, created_by_key, markers }) {
    const sb = adminClient();
    const { data, error } = await sb.from("topics").insert({ name, slug, created_by_key }).select("*").single();
    if (error) throw error;
    const t = data as Topic;
    if (markers?.length) {
      const rows = markersFromSeeds(t.id, slug, markers, true).map((m) => { const { id, created_at, ...rest } = m; void id; void created_at; return rest; });
      await sb.from("markers").insert(rows);
    }
    return t;
  },

  async getMarkers(topicId) {
    const sb = adminClient();
    const [{ data: ms }, { data: cs }] = await Promise.all([sb.from("markers").select("*").eq("topic_id", topicId), sb.from("contributions").select("placements").eq("topic_id", topicId).eq("hidden", false)]);
    const placed = new Map<string, number>();
    for (const c of (cs ?? []) as { placements: { marker_id: string }[] }[]) for (const p of c.placements ?? []) placed.set(p.marker_id, (placed.get(p.marker_id) ?? 0) + 1);
    return ((ms ?? []) as Marker[])
      .map((m): MarkerWithStats => ({ ...m, placed: placed.get(m.id) ?? 0, adopted: m.seeded || (placed.get(m.id) ?? 0) >= ADOPT_AT }))
      .sort((a, b) => a.tier - b.tier || a.order - b.order);
  },
  async proposeMarker(m) {
    const sb = adminClient();
    const { count } = await sb.from("markers").select("id", { count: "exact", head: true }).eq("topic_id", m.topic_id);
    const order = count ?? 0;
    const { data, error } = await sb.from("markers").insert({ ...m, key: `p-${order}-${Date.now().toString(36)}`, group: null, counts: true, order, seeded: false }).select("*").single();
    if (error) throw error;
    return data as Marker;
  },

  async getContributions(topicId) {
    const { data, error } = await adminClient().from("contributions").select("*").eq("topic_id", topicId).eq("hidden", false);
    if (error) throw error;
    return data as Contribution[];
  },
  async getContribution(id) {
    const { data } = await adminClient().from("contributions").select("*").eq("id", id).maybeSingle();
    return (data as Contribution) ?? null;
  },
  async insertContribution(c) {
    const { data, error } = await adminClient().from("contributions").insert(c).select("*").single();
    if (error) throw error;
    return data as Contribution;
  },
  async hasAnonContribution(topicId, anonKey) {
    const { count } = await adminClient().from("contributions").select("id", { count: "exact", head: true }).eq("topic_id", topicId).eq("anon_key", anonKey);
    return (count ?? 0) > 0;
  },
  async getUserContributionForTopic(topicId, userId) {
    const { data } = await adminClient().from("contributions").select("*").eq("topic_id", topicId).eq("user_id", userId).limit(1);
    return (data?.[0] as Contribution) ?? null;
  },
  async deleteContribution(id, userId) {
    const { count } = await adminClient().from("contributions").delete({ count: "exact" }).eq("id", id).eq("user_id", userId);
    return (count ?? 0) > 0;
  },
  async listUserContributions(userId) {
    const { data } = await adminClient().from("contributions").select("*, topic:topic_id(*)").eq("user_id", userId);
    return (data ?? []) as (Contribution & { topic: Topic })[];
  },

  async getStories(topicId, viewerId) {
    const sb = adminClient();
    const { data, error } = await sb.from("stories").select(STORY_SELECT).eq("topic_id", topicId).eq("hidden", false);
    if (error) throw error;
    let liked: Set<string> | undefined;
    if (viewerId) {
      const { data: likes } = await sb.from("story_likes").select("story_id").eq("user_id", viewerId);
      liked = new Set((likes ?? []).map((l) => l.story_id as string));
    }
    const rows = (data as StoryRow[]).map((r) => toStory(r, liked));
    const roots = rows.filter((s) => !s.parent_id).sort((a, b) => b.likes_count - a.likes_count || a.created_at.localeCompare(b.created_at));
    for (const r of roots) r.replies = rows.filter((s) => s.parent_id === r.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    return roots;
  },
  async getStory(id) {
    const { data } = await adminClient().from("stories").select(STORY_SELECT).eq("id", id).maybeSingle();
    return data ? toStory(data as StoryRow) : null;
  },
  async insertStory(s) {
    const { data, error } = await adminClient().from("stories").insert(s).select(STORY_SELECT).single();
    if (error) throw error;
    return toStory(data as StoryRow);
  },
  async deleteStory(id, userId) {
    const { count } = await adminClient().from("stories").delete({ count: "exact" }).eq("id", id).eq("user_id", userId);
    return (count ?? 0) > 0;
  },
  async toggleLike(storyId, userId) {
    const sb = adminClient();
    const { data: existing } = await sb.from("story_likes").select("story_id").eq("story_id", storyId).eq("user_id", userId).maybeSingle();
    if (existing) await sb.from("story_likes").delete().eq("story_id", storyId).eq("user_id", userId);
    else await sb.from("story_likes").insert({ story_id: storyId, user_id: userId });
    const { data } = await sb.from("stories").select("likes_count").eq("id", storyId).single();
    return { liked: !existing, likes_count: data?.likes_count ?? 0 };
  },
  async listUserStories(userId) {
    const { data } = await adminClient().from("stories").select(`${STORY_SELECT}, topic:topic_id(*)`).eq("user_id", userId).eq("hidden", false);
    return ((data ?? []) as (StoryRow & { topic: Topic })[]).map((r) => ({ ...toStory(r), topic: r.topic }));
  },

  async getProfile(userId) {
    const { data } = await adminClient().from("profiles").select("*").eq("id", userId).maybeSingle();
    return (data as Profile) ?? null;
  },
  async getProfileByUsername(username) {
    const { data } = await adminClient().from("profiles").select("*").ilike("username", username).maybeSingle();
    return (data as Profile) ?? null;
  },
  async upsertProfile(p) {
    const { data, error } = await adminClient().from("profiles").upsert(p).select("*").single();
    if (error) throw error;
    return data as Profile;
  },
  async deleteAccount(userId) {
    await adminClient().auth.admin.deleteUser(userId); // cascades to profiles, contributions, stories, likes
  },

  async report(targetType, targetId, reporterKey, reason) {
    const sb = adminClient();
    await sb.from("reports").upsert({ target_type: targetType, target_id: targetId, reporter_key: reporterKey, reason }, { onConflict: "target_type,target_id,reporter_key", ignoreDuplicates: true });
    const { data } = await sb.from(targetType === "topic" ? "topics" : "stories").select("report_count, hidden").eq("id", targetId).single();
    return { report_count: data?.report_count ?? 0, hidden: data?.hidden ?? false };
  },
  async adminListReported() {
    const sb = adminClient();
    const { data: topics } = await sb.from("topics").select("*").or("report_count.gt.0,hidden.eq.true");
    const { data: stories } = await sb.from("stories").select(STORY_SELECT).or("report_count.gt.0,hidden.eq.true");
    return { topics: (topics ?? []) as Topic[], stories: ((stories ?? []) as StoryRow[]).map((r) => toStory(r)) };
  },
  async adminSetHidden(type, id, hidden) {
    const sb = adminClient();
    const patch = hidden ? { hidden } : { hidden, report_count: 0 };
    await sb.from(type === "topic" ? "topics" : "stories").update(patch).eq("id", id);
    if (!hidden) await sb.from("reports").delete().eq("target_type", type).eq("target_id", id);
  },
  async adminDelete(type, id) {
    await adminClient().from(type === "topic" ? "topics" : "stories").delete().eq("id", id);
  },
  async adminMergeTopics(fromId, intoId) {
    const sb = adminClient();
    const from = await this.getTopicById(fromId);
    const into = await this.getTopicById(intoId);
    if (!from || !into || from.id === into.id) return;
    await sb.from("contributions").update({ topic_id: intoId }).eq("topic_id", fromId);
    await sb.from("stories").update({ topic_id: intoId }).eq("topic_id", fromId);
    await sb.from("topics").update({ aliases: Array.from(new Set([...into.aliases, from.slug, from.name.toLowerCase(), ...from.aliases])) }).eq("id", intoId);
    await sb.from("topics").delete().eq("id", fromId);
  },
  async adminListTopics() {
    const { data } = await adminClient().from("topics").select("*").order("name");
    return (data ?? []) as Topic[];
  },
  async purgeSeed() {
    const admin = adminClient();
    const { count } = await admin.from("contributions").delete({ count: "exact" }).eq("is_seed", true);
    // seeded people are throwaway auth users; deleting them cascades to their profiles, stories and likes
    const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
    for (const u of data?.users ?? []) if (u.email?.endsWith("@example.invalid")) await admin.auth.admin.deleteUser(u.id);
    return count ?? 0;
  },
};
