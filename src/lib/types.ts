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
