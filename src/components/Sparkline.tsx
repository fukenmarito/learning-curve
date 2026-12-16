import { line as d3line, curveMonotoneX } from "d3";

export default function Sparkline({ values, width = 96, height = 28, className = "" }: { values: number[] | null; width?: number; height?: number; className?: string }) {
  if (!values || values.length < 2) {
    return (
      <svg width={width} height={height} className={className} aria-hidden="true">
        <line x1={0} y1={height - 1} x2={width} y2={height - 1} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 3" />
      </svg>
    );
  }
  const gen = d3line<number>()
    .x((_, i) => (i / (values.length - 1)) * (width - 2) + 1)
    .y((v) => height - 2 - (v / 100) * (height - 4))
    .curve(curveMonotoneX);
  return (
    <svg width={width} height={height} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="spark" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#e5484d" />
          <stop offset="0.5" stopColor="#12a594" />
          <stop offset="1" stopColor="#7b5ce0" />
        </linearGradient>
      </defs>
      <path d={gen(values) ?? ""} fill="none" stroke="url(#spark)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
