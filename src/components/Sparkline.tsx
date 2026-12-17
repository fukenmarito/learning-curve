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
      <path d={gen(values) ?? ""} fill="none" stroke="#d93a3f" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
