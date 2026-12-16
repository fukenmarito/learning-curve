/** Small line icons, drawn to match the hairline rules. 1.4px strokes, round joins. */
type P = { className?: string; size?: number };
const base = (size = 20) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true });

export const Arrow = ({ className = "", size = 18 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 12h15M13 6l6 6-6 6" /></svg>
);
export const Wave = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M2 15c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 20c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M14 4c3 1 5 4 4 8" /></svg>
);
export const Pan = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M3 11h11a5.5 5.5 0 0 1-11 0ZM14 11h7M8.5 7V4M11.5 7V5" /></svg>
);
export const Door = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M5 21V4a1 1 0 0 1 1-1h8v18M14 3l5 2v16l-5-1M11 12h.01M3 21h18" /></svg>
);
export const Spark = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.5 6.5l2.5 2.5M15 15l2.5 2.5M6.5 17.5 9 15M15 9l2.5-2.5" /></svg>
);
export const Pencil = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 20l4-1 11-11-3-3L5 16l-1 4ZM13 8l3 3" /></svg>
);
export const Compass = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>
);
export const Eye = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
);
export const Frame = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="3" width="18" height="18" /><rect x="6.5" y="6.5" width="11" height="11" /></svg>
);
export const Camera = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M3 8h4l2-3h6l2 3h4v12H3V8Z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const People = ({ className = "", size = 20 }: P) => (
  <svg {...base(size)} className={className}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.3" /><path d="M3 20c.5-4 3-6 6-6s5.5 2 6 6M15 20c.3-2.5 1.5-4 4-4 1.5 0 2.5.7 3 2" /></svg>
);

export function categoryIcon(category: string | null) {
  switch ((category ?? "").toLowerCase()) {
    case "sports":
      return Wave;
    case "crafts":
      return Pan;
    case "life":
      return Door;
    default:
      return Spark;
  }
}
