import Link from "next/link";
import { Eye } from "./Icons";

export default function Nav({ user }: { user: { name: string | null; username: string | null } | null }) {
  return (
    <header className="gutter flex items-center justify-between h-16 relative z-20">
      <Link href="/exhibition" className="heading text-[18px] tracking-tight">
        The Learning <span className="spectrum-text">Curve</span>
      </Link>
      <nav className="flex items-center gap-6">
        <Link href="/exhibition#curves" className="label-md hidden sm:inline hover:opacity-60">Exhibition</Link>
        <Link href="/about" className="label-md hidden sm:inline hover:opacity-60">About</Link>
        <Link href="/" className="label-md hidden sm:inline-flex items-center gap-1.5 hover:opacity-60" title="Back to the front door"><Eye size={14} /> Front door</Link>
        {user ? (
          <Link href={user.username ? `/u/${user.username}` : "/welcome"} className="icon-btn" aria-label="Your profile" title={user.name ?? "Profile"}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3">
              <circle cx="7" cy="4.5" r="2.8" />
              <path d="M1.5 13c.6-3 3-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
            </svg>
          </Link>
        ) : (
          <Link href="/sign-in" className="btn btn-outline btn-sm">Sign in</Link>
        )}
        <Link href="/exhibition#search" className="icon-btn" aria-label="Search">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4">
            <circle cx="6" cy="6" r="4.2" />
            <path d="M9.2 9.2 13 13" />
          </svg>
        </Link>
      </nav>
    </header>
  );
}
