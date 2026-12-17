export type AgeBand = "under18" | "18-24" | "25-34" | "35-49" | "50+";
export type Gender = "woman" | "man" | "nonbinary" | "na";
export type LearnedHow = "lessons" | "self";
export type Status = "ongoing" | "plateaued" | "stopped";
export type Funnel =
  | "email"
  | "instagram-yes"
  | "instagram-no-then-submitted"
  | "account"
  | "seed";

export const AGE_BANDS: { value: AgeBand; label: string }[] = [
  { value: "under18", label: "Under 18" },
  { value: "18-24", label: "18–24" },
  { value: "25-34", label: "25–34" },
  { value: "35-49", label: "35–49" },
  { value: "50+", label: "50+" },
];
export const GENDERS: { value: Gender; label: string }[] = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "nonbinary", label: "Non-binary" },
  { value: "na", label: "Prefer not to say" },
];

export type MarkerKind = "did" | "threshold" | "standing";
export type Intensity = "daily" | "most-days" | "weekly" | "monthly" | "rarely";

/** The five tiers every ladder is built from. The top rung defines "expert" for that room. */
export const TIERS = ["First steps", "Getting there", "Solid", "Advanced", "Elite"] as const;

export const INTENSITIES: { value: Intensity; label: string; perWeek: number }[] = [
  { value: "daily", label: "Most days", perWeek: 6 },
  { value: "most-days", label: "3–4 times a week", perWeek: 3.5 },
  { value: "weekly", label: "About weekly", perWeek: 1 },
  { value: "monthly", label: "A few times a month", perWeek: 0.5 },
  { value: "rarely", label: "Now and then", perWeek: 0.15 },
];

/**
 * A marker is something people in that world actually use to size each other up: got barreled,
 * ran a sub-3, competed on the QS. Nobody self-reports a tier; the markers they place do it.
 */
export interface Marker {
  id: string;
  topic_id: string;
  key: string;
  label: string;
  detail: string | null;
  tier: number; // 0..4, index into TIERS
  kind: MarkerKind;
  group: string | null; // threshold markers of one measure share a group (marathon time: sub-4, sub-3:30, sub-3)
  counts: boolean; // false = flavour: marks the timeline, doesn't move your tier (a surf trip says commitment, not skill)
  order: number;
  seeded: boolean;
  proposed_by: string | null;
  created_at: string;
}

export interface MarkerWithStats extends Marker {
  placed: number;
  adopted: boolean;
}

export type MarkerSeed = Pick<Marker, "key" | "label" | "tier" | "kind"> & Partial<Pick<Marker, "detail" | "group" | "counts">>;

export interface Placement {
  marker_id: string;
  t_days: number;
}

export interface Topic {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string | null;
  aliases: string[];
  people_noun: string | null;
  hidden: boolean;
  report_count: number;
  created_at: string;
}

export interface TopicWithStats extends Topic {
  count: number;
  sparkline: number[] | null;
  hook: string | null;
  mood: number | null; // typical feeling late on, 0..100; tints the room's cluster
  markers: number;
}

export interface Contribution {
  id: string;
  topic_id: string;
  user_id: string | null;
  anon_key: string | null;
  duration_days: number;
  times: number[];
  skill: number[];
  feeling: number[];
  placements: Placement[];
  intensity: Intensity | null;
  age_band: AgeBand | null;
  gender: Gender | null;
  prior_experience: boolean | null;
  prior_experience_text: string | null;
  learned_how: LearnedHow | null;
  status: Status | null;
  email: string | null;
  funnel: Funnel;
  is_seed: boolean;
  hidden: boolean;
  created_at: string;
}

export type NewContribution = Omit<Contribution, "id" | "created_at" | "hidden" | "is_seed"> & {
  is_seed?: boolean;
};

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  instagram: string | null;
  link: string | null;
  show_details: boolean;
  created_at: string;
}

export interface Story {
  id: string;
  topic_id: string;
  user_id: string;
  parent_id: string | null;
  t_days: number;
  marker_id: string | null;
  text: string;
  likes_count: number;
  author_line: string | null;
  hidden: boolean;
  report_count: number;
  created_at: string;
  author: { username: string; display_name: string; instagram: string | null } | null;
  liked_by_me?: boolean;
  replies?: Story[];
}

export interface Filters {
  age?: AgeBand[];
  gender?: Gender[];
  prior?: boolean;
  how?: LearnedHow;
  intensity?: Intensity[];
}

/** For one marker: how long people took to get there, and how many of those far enough in have it. */
export interface LadderStat {
  marker_id: string;
  n: number; // people who placed it
  total: number; // people in this view
  share: number | null; // of people who've been at it at least the median time, the share who have it
  p25: number | null;
  median: number | null;
  p75: number | null;
  times: number[] | null; // individual placement times while the room is small
}

export interface CrowdPoint {
  t: number;
  median: number;
  p25: number;
  p75: number;
  n: number;
}

export interface IndividualCurve {
  times: number[];
  skill: number[];
  feeling: number[];
}

export interface CrowdCurve {
  count: number;
  skill: CrowdPoint[];
  feeling: CrowdPoint[];
  individuals: IndividualCurve[] | null;
  maxDays: number;
  ladder: LadderStat[];
}

export interface SessionUser {
  id: string;
  email: string | null;
  profile: Profile | null;
}

export interface Report {
  id: string;
  target_type: "topic" | "story";
  target_id: string;
  reason: string | null;
  reporter_key: string;
  created_at: string;
}
