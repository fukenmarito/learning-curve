"use client";
import { useEffect, useRef } from "react";
import { SPECTRUM } from "@/lib/words";

interface Props {
  /** Real curves (values 0..100, evenly spaced in stretched time) to shape the field. */
  curves?: number[][];
  density?: number;
  className?: string;
}

function defaultCurve(n = 24): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const v = 100 / (1 + Math.exp(-(x - 0.45) * 8));
    out.push(v * 0.92 + (x > 0.35 && x < 0.5 ? -6 : 0));
  }
  return out;
}

function gauss() {
  let u = 0,
    v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Thousands of soft spectrum dots that drift in and settle into a learning curve, then breathe. */
export default function ParticleField({ curves, density = 1, className = "" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shapes = curves && curves.length ? curves : [defaultCurve()];

    let w = 0,
      h = 0,
      dpr = 1;
    type P = { sx: number; sy: number; tx: number; ty: number; r: number; c: string; a: number; ph: number; d: number };
    let ps: P[] = [];
    let start = 0;
    let raf = 0;
    let visible = true;

    function build() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas!.clientWidth;
      h = canvas!.clientHeight;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(3200, (w * h) / 260) * density);
      ps = [];
      const left = w * 0.06,
        right = w * 0.96,
        top = h * 0.22,
        bottom = h * 0.9;
      for (let i = 0; i < n; i++) {
        const ci = Math.floor(Math.random() * shapes.length);
        const curve = shapes[ci];
        const u = Math.pow(Math.random(), 0.9);
        const idx = u * (curve.length - 1);
        const i0 = Math.floor(idx),
          i1 = Math.min(curve.length - 1, i0 + 1);
        const v = curve[i0] + (curve[i1] - curve[i0]) * (idx - i0);
        const spread = 0.045 + 0.08 * Math.abs(gauss()) * (1 - u * 0.5);
        const tx = left + u * (right - left) + gauss() * w * 0.012;
        const ty = bottom - (v / 100) * (bottom - top) + gauss() * h * spread;
        ps.push({
          sx: Math.random() * w,
          sy: Math.random() * h,
          tx,
          ty,
          r: 0.6 + Math.random() * 1.5,
          c: SPECTRUM[(ci * 3 + Math.floor(Math.random() * 3)) % SPECTRUM.length],
          a: 0.25 + Math.random() * 0.6,
          ph: Math.random() * Math.PI * 2,
          d: Math.random() * 900,
        });
      }
    }

    function ease(t: number) {
      return 1 - Math.pow(1 - t, 3);
    }

    function frame(now: number) {
      if (!start) start = now;
      const t = now - start;
      ctx!.clearRect(0, 0, w, h);
      for (const p of ps) {
        const k = reduced ? 1 : ease(Math.max(0, Math.min(1, (t - p.d) / 2600)));
        const breathe = reduced ? 0 : Math.sin(t / 1400 + p.ph) * 1.8;
        const x = p.sx + (p.tx - p.sx) * k;
        const y = p.sy + (p.ty - p.sy) * k + breathe * k;
        ctx!.globalAlpha = p.a * (0.3 + 0.7 * k);
        ctx!.fillStyle = p.c;
        ctx!.beginPath();
        ctx!.arc(x, y, p.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
      if (!reduced && visible) raf = requestAnimationFrame(frame);
    }

    build();
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(() => {
      build();
      if (reduced) frame(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduced) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [curves, density]);

  return <canvas ref={ref} className={`block w-full h-full ${className}`} aria-hidden="true" />;
}
