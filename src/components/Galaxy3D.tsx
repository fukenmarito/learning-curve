"use client";
import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

/** The four feelings of learning, as regions of the galaxy you fly through. Classic spectrum, paint on paper. */
export const REGIONS = [
  { key: "euphoric", word: "Euphoric", line: "The honeymoon. Everything is new, everything is bright, and you can't stop.", colors: ["#e5484d", "#f07a1a", "#d9a400", "#f2b134"] },
  { key: "frustrating", word: "Frustrating", line: "The wall. Dense, hot, slow. You know what good looks like and you're not there.", colors: ["#b8243a", "#d6409f", "#7b5ce0", "#e5484d"] },
  { key: "okay", word: "Okay", line: "The grind. Cool and steady. Nothing dramatic, just showing up again.", colors: ["#12a594", "#2f6feb", "#6d8f9a", "#7b5ce0"] },
  { key: "fun", word: "Fun", line: "It clicks. Open, light, quick. Your body knows before you do.", colors: ["#2fa84f", "#12a594", "#2f6feb", "#d9a400"] },
];

/** Where you are on the scroll, 0..1, and what the caption says there. */
export const STATIONS: { end: number; region: number | null; word: string; line: string }[] = [
  { end: 0.06, region: null, word: "Scroll to fly in", line: "Every dot is a moment someone drew. Scroll, and we go through." },
  { end: 0.28, region: 0, word: REGIONS[0].word, line: REGIONS[0].line },
  { end: 0.48, region: 1, word: REGIONS[1].word, line: REGIONS[1].line },
  { end: 0.64, region: 2, word: REGIONS[2].word, line: REGIONS[2].line },
  { end: 0.76, region: 3, word: REGIONS[3].word, line: REGIONS[3].line },
  { end: 0.94, region: null, word: "The whole thing", line: "Pull back and it's one shape. Everyone's path at once, turning, breathing." },
  { end: 1.01, region: null, word: "Back in", line: "Yours is in here somewhere. Or it will be." },
];

const ARMS = 3;
const R0 = 2,
  R1 = 62,
  TWIST = 5.2;

function armPoint(arm: number, u: number, h = 0): THREE.Vector3 {
  const r = R0 + u * (R1 - R0);
  const th = (arm * Math.PI * 2) / ARMS + u * TWIST;
  return new THREE.Vector3(Math.cos(th) * r, h, Math.sin(th) * r);
}

function hex(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
}

/** Which feeling lives where: outer arm 0 is euphoria, the core is frustration, arm 1 is okay then fun, arm 2 echoes. */
function regionWeights(arm: number, u: number): number[] {
  const w = [0, 0, 0, 0];
  const core = 1 - smooth(0.12, 0.34, u);
  w[1] += core;
  const outer = smooth(0.2, 0.42, u);
  if (arm === 0) w[0] += outer;
  if (arm === 1) {
    w[2] += outer * (1 - smooth(0.52, 0.7, u));
    w[3] += smooth(0.52, 0.7, u);
  }
  if (arm === 2) {
    w[3] += outer * (1 - smooth(0.55, 0.75, u)) * 0.6;
    w[0] += smooth(0.55, 0.75, u) * 0.8;
    w[2] += outer * 0.4;
  }
  const s = w.reduce((a, b) => a + b, 0) || 1;
  return w.map((x) => x / s);
}
function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const VERT = /* glsl */ `
attribute vec4 aAttr; // size, seed, u, alphaMul
attribute vec3 aColor;
uniform float uTime;
uniform float uScale;
varying vec3 vColor;
varying float vAlpha;
varying float vSeed;
void main() {
  float u = aAttr.z;
  float omega = 0.014 / (0.22 + u);
  float ang = uTime * omega;
  float breathe = 1.0 + 0.05 * sin(uTime * 0.21 + u * 1.7);
  vec3 p = position;
  float c = cos(ang), s = sin(ang);
  p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c) * vec3(breathe, 1.0, breathe);
  p += 0.4 * vec3(sin(uTime * 0.29 + aAttr.y * 17.0), sin(uTime * 0.21 + aAttr.y * 29.0), cos(uTime * 0.25 + aAttr.y * 13.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  gl_PointSize = clamp(aAttr.x * uScale / max(dist, 0.001), 1.0, 150.0);
  gl_Position = projectionMatrix * mv;
  vColor = aColor;
  vAlpha = aAttr.w * smoothstep(1.2, 7.0, dist) * (1.0 - smoothstep(170.0, 330.0, dist));
  vSeed = aAttr.y;
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying float vAlpha;
varying float vSeed;
uniform float uAlpha;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q) * 2.0;
  float a = atan(q.y, q.x);
  float edge = 0.86 + 0.05 * sin(a * 2.0 + vSeed * 31.0) + 0.035 * sin(a * 5.0 + vSeed * 57.0) + 0.02 * sin(a * 9.0 + vSeed * 91.0);
  float m = 1.0 - smoothstep(edge * 0.35, edge, d);
  float alpha = m * vAlpha * uAlpha;
  gl_FragColor = vec4(mix(vec3(1.0), vColor, alpha), 1.0);
}`;

interface Props {
  progressRef: MutableRefObject<number>;
  mouseRef: MutableRefObject<{ x: number; y: number }>;
}

/**
 * A 3D galaxy of paint splatters you fly through as you scroll. Three spiral arms with differential
 * rotation and a slow breathe; each feeling is a region of space; the camera path dives in along the
 * euphoric arm, through the frustrating core, out along the calm and fun stretch, pulls up to see the
 * whole thing turning, then comes back down for the door.
 */
export default function Galaxy3D({ progressRef, mouseRef }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    THREE.ColorManagement.enabled = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setClearColor(new THREE.Color("#f1ece2"), 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(64, 1, 0.1, 420);

    // ---- the galaxy
    const mobile = window.innerWidth < 768;
    const N = mobile ? 7000 : 16000;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const attr = new Float32Array(N * 4);
    const palettes = REGIONS.map((r) => r.colors.map(hex));
    let seed = 7;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const gauss = () => {
      let u = 0,
        v = 0;
      while (u === 0) u = rand();
      while (v === 0) v = rand();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    for (let i = 0; i < N; i++) {
      const arm = i % ARMS;
      const u = Math.pow(rand(), 0.85);
      const spread = 0.16 + 0.1 * (1 - u);
      const r = R0 + u * (R1 - R0);
      const th = (arm * Math.PI * 2) / ARMS + u * TWIST + gauss() * spread * (1 + u * 1.5);
      const rr = r * (1 + gauss() * 0.06);
      const thick = 1.6 + 5 * (1 - u) * (1 - u);
      pos[i * 3] = Math.cos(th) * rr;
      pos[i * 3 + 1] = gauss() * thick;
      pos[i * 3 + 2] = Math.sin(th) * rr;
      const w = regionWeights(arm, u);
      // pick a region by weight, then a colour inside it, with a little paper-mix toward a neighbour
      let pickR = 0,
        acc = rand();
      for (let k = 0; k < 4; k++) {
        acc -= w[k];
        if (acc <= 0) {
          pickR = k;
          break;
        }
      }
      const pal = palettes[pickR];
      const c = pal[Math.floor(rand() * pal.length)];
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
      const blob = rand() < 0.012;
      attr[i * 4] = blob ? 3.5 + rand() * 4 : 0.35 + Math.pow(rand(), 2.2) * 1.6; // size
      attr[i * 4 + 1] = rand() * 1000; // seed
      attr[i * 4 + 2] = u;
      attr[i * 4 + 3] = (blob ? 0.1 : 0.3 + rand() * 0.38) * (pickR === 1 ? 1.2 : 1); // alpha; the frustrating core is denser
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aAttr", new THREE.BufferAttribute(attr, 4));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uAlpha: { value: 1 } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.MultiplyBlending,
      premultipliedAlpha: true,
    });
    scene.add(new THREE.Points(geo, mat));

    // ---- the camera path: dive along arm 0, through the core, out along arm 1, pull up, orbit, come back down
    const path = new THREE.CatmullRomCurve3(
      [
        armPoint(0, 1.08, 9), // outside, looking down the arm
        armPoint(0, 0.86, 2.5),
        armPoint(0, 0.66, 0.6),
        armPoint(0, 0.46, -0.4),
        armPoint(0, 0.26, -0.8), // into the core
        new THREE.Vector3(0.5, -1.2, 0.5),
        armPoint(1, 0.2, -0.6),
        armPoint(1, 0.4, 0.3), // okay
        armPoint(1, 0.6, 0.8),
        armPoint(1, 0.8, 1.6), // fun
        armPoint(1, 1.0, 6),
        new THREE.Vector3(30, 46, 70), // pull out
        new THREE.Vector3(-40, 78, 40), // see it all, turning
        new THREE.Vector3(-70, 52, -40),
        armPoint(2, 1.15, 18), // come back down over arm 2
        armPoint(2, 0.98, 7),
      ],
      false,
      "centripetal",
      0.5,
    );
    const center = new THREE.Vector3(0, 0, 0);
    const landing = armPoint(2, 0.55, 0);

    // ---- state
    let w = 0,
      h = 0,
      raf = 0,
      visible = true,
      t = progressRef.current,
      mx = 0,
      my = 0;
    const t0 = performance.now();
    const camPos = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    const target = new THREE.Vector3();

    function resize() {
      w = canvas!.clientWidth;
      h = canvas!.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      mat.uniforms.uScale.value = h * (mobile ? 0.9 : 1.1);
    }

    function frame(now: number) {
      const time = reduced ? 0 : (now - t0) / 1000;
      // calm: progress eases toward the scroll position
      t += (progressRef.current - t) * (reduced ? 1 : 0.055);
      mx += (mouseRef.current.x - mx) * 0.04;
      my += (mouseRef.current.y - my) * 0.04;
      mat.uniforms.uTime.value = time;

      const tt = Math.min(1, Math.max(0, t));
      path.getPointAt(tt, camPos);
      path.getPointAt(Math.min(1, tt + 0.025), ahead);
      // while pulled out, look at the galaxy itself
      const out = smooth(0.7, 0.8, tt);
      const land = smooth(0.9, 0.97, tt);
      target.copy(ahead).lerp(center, out).lerp(landing, land);
      camera.position.copy(camPos);
      camera.up.set(0, 1, 0);
      camera.lookAt(target);
      camera.rotateY(-mx * 0.09);
      camera.rotateX(-my * 0.06);

      renderer.render(scene, camera);
      if (visible) raf = requestAnimationFrame(frame);
    }

    resize();
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const onVis = () => {
      visible = document.visibilityState === "visible";
      if (visible) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [progressRef, mouseRef]);

  return <canvas ref={ref} className="block w-full h-full" aria-hidden="true" />;
}
