"use client";
import { AGE_BANDS, GENDERS, INTENSITIES, type AgeBand, type Filters, type Gender, type Intensity } from "@/lib/types";

function toggle<T>(arr: T[] | undefined, v: T): T[] | undefined {
  const next = arr?.includes(v) ? arr.filter((x) => x !== v) : [...(arr ?? []), v];
  return next.length ? next : undefined;
}

export default function FilterChips({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const rows: { label: string; chips: { label: string; active: boolean; onClick: () => void }[] }[] = [
    {
      label: "Age when they started",
      chips: AGE_BANDS.map((a) => ({
        label: a.label,
        active: !!value.age?.includes(a.value),
        onClick: () => onChange({ ...value, age: toggle<AgeBand>(value.age, a.value) }),
      })),
    },
    {
      label: "Gender",
      chips: GENDERS.map((g) => ({
        label: g.label,
        active: !!value.gender?.includes(g.value),
        onClick: () => onChange({ ...value, gender: toggle<Gender>(value.gender, g.value) }),
      })),
    },
    {
      label: "How often they were at it",
      chips: INTENSITIES.map((i) => ({
        label: i.label,
        active: !!value.intensity?.includes(i.value),
        onClick: () => onChange({ ...value, intensity: toggle<Intensity>(value.intensity, i.value) }),
      })),
    },
    {
      label: "Related experience before",
      chips: [
        { label: "Yes", active: value.prior === true, onClick: () => onChange({ ...value, prior: value.prior === true ? undefined : true }) },
        { label: "No", active: value.prior === false, onClick: () => onChange({ ...value, prior: value.prior === false ? undefined : false }) },
      ],
    },
    {
      label: "How they learned",
      chips: [
        { label: "Lessons or coach", active: value.how === "lessons", onClick: () => onChange({ ...value, how: value.how === "lessons" ? undefined : "lessons" }) },
        { label: "Self-taught", active: value.how === "self", onClick: () => onChange({ ...value, how: value.how === "self" ? undefined : "self" }) },
      ],
    },
  ];
  return (
    <div>
      {rows.map((r) => (
        <div key={r.label} className="grid sm:grid-cols-[220px_1fr] gap-3 py-4 hair-b items-start">
          <div className="label text-ink-60 pt-2">{r.label}</div>
          <div className="flex flex-wrap gap-2">
            {r.chips.map((c) => (
              <button key={c.label} type="button" className="chip" data-active={c.active} onClick={c.onClick}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
