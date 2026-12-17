import { MONTH, WEEK, YEAR } from "./time";

/** "When?" chips for placing a marker, cut to what fits inside how long someone's been at it. */
export const WHEN_OPTIONS: { label: string; days: number }[] = [
  { label: "Week 1", days: 4 },
  { label: "Month 1", days: Math.round(3 * WEEK) },
  { label: "Month 2", days: Math.round(2 * MONTH) },
  { label: "Month 3", days: Math.round(3 * MONTH) },
  { label: "Month 6", days: Math.round(6 * MONTH) },
  { label: "Month 9", days: Math.round(9 * MONTH) },
  { label: "Year 1", days: Math.round(YEAR) },
  { label: "Year 2", days: Math.round(2 * YEAR) },
  { label: "Year 3", days: Math.round(3 * YEAR) },
  { label: "Year 5", days: Math.round(5 * YEAR) },
  { label: "Year 7", days: Math.round(7 * YEAR) },
  { label: "Year 10", days: Math.round(10 * YEAR) },
  { label: "Year 15", days: Math.round(15 * YEAR) },
  { label: "Year 20+", days: Math.round(20 * YEAR) },
];

export function whenOptions(duration: number) {
  const inside = WHEN_OPTIONS.filter((o) => o.days <= duration * 1.05);
  return inside.length ? inside : WHEN_OPTIONS.slice(0, 1);
}
