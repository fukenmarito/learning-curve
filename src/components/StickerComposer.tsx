"use client";
import { useEffect, useRef, useState } from "react";
import { Camera } from "./Icons";

type Format = "story" | "square";
const SIZES: Record<Format, [number, number]> = { story: [1080, 1920], square: [1080, 1080] };

/**
 * Put the curve sticker on top of a photo. Everything happens in the browser: the photo never leaves the device.
 * Drag to move the sticker, use the slider to resize, download at full size.
 */
export default function StickerComposer({ stickerUrl, fileName }: { stickerUrl: string; fileName: string }) {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [sticker, setSticker] = useState<HTMLImageElement | null>(null);
  const [format, setFormat] = useState<Format>("story");
  const [pos, setPos] = useState({ x: 0.5, y: 0.62 }); // sticker centre, as a fraction of the canvas
  const [scale, setScale] = useState(0.78); // sticker width as a fraction of the canvas width
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setSticker(img);
    img.src = stickerUrl;
  }, [stickerUrl]);

  function onFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("That's not an image.");
    setError(null);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setPhoto(img);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function draw(target: HTMLCanvasElement, full: boolean) {
    const [W, H] = SIZES[format];
    const k = full ? 1 : target.width / W;
    const ctx = target.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.scale(k, k);
    if (photo) {
      const r = Math.max(W / photo.width, H / photo.height);
      const pw = photo.width * r,
        ph = photo.height * r;
      ctx.drawImage(photo, (W - pw) / 2, (H - ph) / 2, pw, ph);
    } else {
      ctx.fillStyle = "#e8e1d4";
      ctx.fillRect(0, 0, W, H);
    }
    if (sticker) {
      const sw = W * scale;
      const sh = sw * (sticker.height / sticker.width);
      ctx.shadowColor = "rgba(0,0,0,0.25)";
      ctx.shadowBlur = 40 * (full ? 1 : 1);
      ctx.shadowOffsetY = 12;
      ctx.drawImage(sticker, pos.x * W - sw / 2, pos.y * H - sh / 2, sw, sh);
      ctx.shadowColor = "transparent";
    }
  }

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const [W, H] = SIZES[format];
    const cw = 300;
    c.width = cw;
    c.height = Math.round((cw * H) / W);
    draw(c, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, sticker, format, pos, scale]);

  function pointer(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }

  async function download() {
    const [W, H] = SIZES[format];
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    draw(c, true);
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-${format}.png`;
    a.click();
  }

  return (
    <div className="grid md:grid-cols-[auto_1fr] gap-8 items-start">
      <canvas
        ref={canvasRef}
        className="hair bg-bone-deep touch-none cursor-grab active:cursor-grabbing"
        style={{ width: 300 }}
        onPointerDown={(e) => {
          const p = pointer(e);
          drag.current = { dx: pos.x - p.x, dy: pos.y - p.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const p = pointer(e);
          setPos({ x: Math.min(1, Math.max(0, p.x + drag.current.dx)), y: Math.min(1, Math.max(0, p.y + drag.current.dy)) });
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      <div>
        <div className="label text-ink-60 mb-3">Sticker on a photo</div>
        <h3 className="heading text-[24px] mb-2">{photo ? "Drag it where you want it." : "Pick a photo from that day."}</h3>
        <p className="text-ink-60 text-[15px] mb-6 max-w-[40ch]">The curve goes on top like a sticker. Your photo stays on your device, nothing is uploaded.</p>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <button className="btn btn-sm inline-flex items-center gap-2" onClick={() => fileRef.current?.click()}>
            <Camera size={16} /> {photo ? "Change photo" : "Choose a photo"}
          </button>
          <div className="flex items-center gap-1">
            {(["story", "square"] as Format[]).map((f) => (
              <button key={f} className="chip" data-active={format === f} onClick={() => setFormat(f)}>{f}</button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-4 mb-6 max-w-sm">
          <span className="label text-ink-60 w-12">Size</span>
          <input type="range" min={0.35} max={1} step={0.01} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="flex-1 accent-ink" />
        </label>
        {error && <p className="label text-coral mb-4">{error}</p>}
        <button className="btn btn-sm" disabled={!sticker} onClick={download}>Download {format === "story" ? "for stories" : "square"} with photo</button>
      </div>
    </div>
  );
}
