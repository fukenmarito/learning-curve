import type { Contribution, Marker, MarkerSeed, MarkerWithStats, NewContribution, Profile, Story, Topic, TopicWithStats } from "../types";

export interface NewStory {
  topic_id: string;
  user_id: string;
  parent_id: string | null;
  t_days: number;
  marker_id: string | null;
  text: string;
  author_line: string | null;
}

export interface NewMarker {
  topic_id: string;
  label: string;
  detail: string | null;
  tier: number;
  kind: Marker["kind"];
  proposed_by: string;
}

export interface DB {
  listTopics(): Promise<TopicWithStats[]>;
  searchTopics(q: string): Promise<TopicWithStats[]>;
  getTopic(slug: string): Promise<Topic | null>;
  getTopicById(id: string): Promise<Topic | null>;
  createTopic(input: { name: string; slug: string; created_by_key: string; markers?: MarkerSeed[] }): Promise<Topic>;

  getMarkers(topicId: string): Promise<MarkerWithStats[]>;
  proposeMarker(m: NewMarker): Promise<Marker>;

  getContributions(topicId: string): Promise<Contribution[]>;
  getContribution(id: string): Promise<Contribution | null>;
  insertContribution(c: NewContribution): Promise<Contribution>;
  hasAnonContribution(topicId: string, anonKey: string): Promise<boolean>;
  getUserContributionForTopic(topicId: string, userId: string): Promise<Contribution | null>;
  deleteContribution(id: string, userId: string): Promise<boolean>;
  listUserContributions(userId: string): Promise<(Contribution & { topic: Topic })[]>;

  getStories(topicId: string, viewerId?: string | null): Promise<Story[]>;
  getStory(id: string): Promise<Story | null>;
  insertStory(s: NewStory): Promise<Story>;
  deleteStory(id: string, userId: string): Promise<boolean>;
  toggleLike(storyId: string, userId: string): Promise<{ liked: boolean; likes_count: number }>;
  listUserStories(userId: string): Promise<(Story & { topic: Topic })[]>;

  getProfile(userId: string): Promise<Profile | null>;
  getProfileByUsername(username: string): Promise<Profile | null>;
  upsertProfile(p: Omit<Profile, "created_at">): Promise<Profile>;
  deleteAccount(userId: string): Promise<void>;

  report(targetType: "topic" | "story", targetId: string, reporterKey: string, reason: string | null): Promise<{ report_count: number; hidden: boolean }>;
  adminListReported(): Promise<{ topics: Topic[]; stories: Story[] }>;
  adminSetHidden(type: "topic" | "story", id: string, hidden: boolean): Promise<void>;
  adminDelete(type: "topic" | "story", id: string): Promise<void>;
  adminMergeTopics(fromId: string, intoId: string): Promise<void>;
  adminListTopics(): Promise<Topic[]>;

  purgeSeed(): Promise<number>;
}
