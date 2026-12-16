import Link from "next/link";

export default function Footer() {
  const donate = process.env.NEXT_PUBLIC_DONATE_URL || "#";
  return (
    <footer className="gutter hair-t mt-24 py-10 flex flex-wrap items-center justify-between gap-6">
      <div className="label text-ink-60">The Learning Curve · an open, human experiment</div>
      <div className="flex gap-6 items-center">
        <Link href="/about" className="arrow-link">About the experiment →</Link>
        <a href={donate} target="_blank" rel="noreferrer" className="arrow-link">Buy me a coffee →</a>
      </div>
    </footer>
  );
}
