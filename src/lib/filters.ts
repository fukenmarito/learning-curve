import type { AgeBand, Filters, Gender, Intensity, LearnedHow } from "./types";

const AGES: AgeBand[] = ["under18", "18-24", "25-34", "35-49", "50+"];
const GENDERS: Gender[] = ["woman", "man", "nonbinary", "na"];
const INTENS: Intensity[] = ["daily", "most-days", "weekly", "monthly", "rarely"];

export function parseFilters(sp: URLSearchParams, prefix = ""): Filters {
  const f: Filters = {};
  const age = sp.getAll(prefix + "age").flatMap((s) => s.split(",")).filter((a): a is AgeBand => AGES.includes(a as AgeBand));
  if (age.length) f.age = age;
  const gender = sp.getAll(prefix + "gender").flatMap((s) => s.split(",")).filter((g): g is Gender => GENDERS.includes(g as Gender));
  if (gender.length) f.gender = gender;
  const prior = sp.get(prefix + "prior");
  if (prior === "yes") f.prior = true;
  if (prior === "no") f.prior = false;
  const how = sp.get(prefix + "how");
  if (how === "lessons" || how === "self") f.how = how as LearnedHow;
  const intensity = sp.getAll(prefix + "intensity").flatMap((s) => s.split(",")).filter((i): i is Intensity => INTENS.includes(i as Intensity));
  if (intensity.length) f.intensity = intensity;
  return f;
}

export function filtersToParams(f: Filters, prefix = ""): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.age?.length) sp.set(prefix + "age", f.age.join(","));
  if (f.gender?.length) sp.set(prefix + "gender", f.gender.join(","));
  if (f.prior !== undefined) sp.set(prefix + "prior", f.prior ? "yes" : "no");
  if (f.how) sp.set(prefix + "how", f.how);
  if (f.intensity?.length) sp.set(prefix + "intensity", f.intensity.join(","));
  return sp;
}

export function filtersKey(f: Filters | undefined): string {
  return f ? filtersToParams(f).toString() : "";
}

export function isEmptyFilters(f: Filters | undefined) {
  return !f || filtersKey(f) === "";
}

const AGE_LABEL: Record<AgeBand, string> = {
  under18: "under 18",
  "18-24": "18–24",
  "25-34": "25–34",
  "35-49": "35–49",
  "50+": "50+",
};
const GENDER_LABEL: Record<Gender, string> = {
  woman: "women",
  man: "men",
  nonbinary: "non-binary people",
  na: "unspecified",
};

const INTENSITY_LABEL: Record<Intensity, string> = {
  daily: "at it most days",
  "most-days": "at it 3–4× a week",
  weekly: "at it weekly",
  monthly: "at it a few times a month",
  rarely: "at it now and then",
};

/** "started at 18–24 · self-taught" */
export function describeFilters(f: Filters | undefined): string {
  if (!f) return "everyone";
  const parts: string[] = [];
  if (f.gender?.length) parts.push(f.gender.map((g) => GENDER_LABEL[g]).join(" or "));
  if (f.age?.length) parts.push("started " + f.age.map((a) => AGE_LABEL[a]).join(" or "));
  if (f.prior !== undefined) parts.push(f.prior ? "with related experience" : "no related experience");
  if (f.how) parts.push(f.how === "lessons" ? "with lessons" : "self-taught");
  if (f.intensity?.length) parts.push(f.intensity.map((i) => INTENSITY_LABEL[i]).join(" or "));
  return parts.length ? parts.join(" · ") : "everyone";
}
