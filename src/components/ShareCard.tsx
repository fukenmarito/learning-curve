"use client";
import { useState } from "react";
import StickerComposer from "./StickerComposer";

export default function ShareCard({ contributionId, topicName }: { contributionId: string; topicName: string }) {
  const story = `/api/share/${contributionId}?format=story`;
  const square = `/api/share/${contributionId}?format=square`;
  const sticker = `/api/share/${contributionId}?format=sticker`;
  const [canShare] = useState(() => typeof navigator !== "undefined" && "share" in navigator && "canShare" in navigator);
  const [sharing, setSharing] = useState(false);

  async function share(url: string, name: string) {
    setSharing(true);
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${topicName} · The Learning Curve` });
      else window.open(url, "_blank");
    } catch {
      /* cancelled */
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="flex flex-col gap-14">
    <StickerComposer stickerUrl={sticker} fileName={`learning-curve-${contributionId}`} />
    <div className="grid md:grid-cols-[auto_1fr] gap-8 items-start hair-t pt-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={story} alt={`Your ${topicName} curve`} width={270} height={480} className="hair bg-bone" />
      <div>
        <div className="label text-ink-60 mb-3">Or the plain card</div>
        <h3 className="heading text-[24px] mb-2">Just the curve, Strava style.</h3>
        <p className="text-ink-60 text-[15px] mb-6 max-w-[40ch]">Your line over the typical path, Strava style. Tag the project so the next person finds it.</p>
        <div className="flex flex-wrap gap-3">
          <a className="btn btn-sm" href={story} download={`learning-curve-${contributionId}-story.png`}>Download for stories</a>
          <a className="btn btn-sm btn-outline" href={square} download={`learning-curve-${contributionId}-square.png`}>Download square</a>
          {canShare && (
            <button className="btn btn-sm btn-outline" disabled={sharing} onClick={() => share(story, "learning-curve.png")}>Share…</button>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
