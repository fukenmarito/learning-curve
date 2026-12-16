import Link from "next/link";

export default function NotFound() {
  return (
    <div className="gutter pt-24 max-w-2xl">
      <div className="label text-ink-60 mb-3">404</div>
      <h1 className="heading text-[clamp(32px,5vw,64px)] mb-6">This wall is empty.</h1>
      <Link href="/" className="arrow-link">Back to the exhibition →</Link>
    </div>
  );
}
