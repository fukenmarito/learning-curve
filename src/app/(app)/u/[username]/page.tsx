import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";
import Sparkline from "@/components/Sparkline";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { formatDays, readoutTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const p = await (await getDB()).getProfileByUsername(username);
  return { title: p ? p.display_name : "Profile" };
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const db = await getDB();
  const profile = await db.getProfileByUsername(username);
  if (!profile) notFound();
  const me = await getCurrentUser();
  const own = me?.id === profile.id;
  const [curves, stories] = await Promise.all([db.listUserContributions(profile.id), db.listUserStories(profile.id)]);

  return (
    <div className="gutter pt-16">
      <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
        <div>
          <div className="label text-ink-60 mb-3">
            On the wall since {new Date(profile.created_at).getFullYear()}
            {own && " · this is you"}
          </div>
          <h1 className="display text-[clamp(40px,7vw,96px)]">{profile.display_name}</h1>
          {profile.bio && <p className="text-ink-60 mt-4 max-w-[48ch]">{profile.bio}</p>}
          <div className="flex gap-6 mt-4">
            {profile.instagram && (
              <a href={`https://instagram.com/${profile.instagram}`} target="_blank" rel="noreferrer" className="arrow-link">@{profile.instagram} ↗</a>
            )}
            {profile.link && (
              <a href={profile.link} target="_blank" rel="noreferrer" className="arrow-link">{profile.link.replace(/^https?:\/\//, "")} ↗</a>
            )}
          </div>
        </div>
        {own && (
          <div className="flex items-center gap-6">
            <Link href={`/welcome?next=/u/${profile.username}`} className="btn btn-outline btn-sm">Edit profile</Link>
            <form action="/auth/signout" method="post"><button className="arrow-link">Sign out →</button></form>
          </div>
        )}
      </div>

      <section className="mb-16">
        <div className="label text-ink-60 mb-4">Curves drawn · {curves.length}</div>
        {curves.length === 0 ? (
          <p className="text-ink-60">Nothing drawn yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
            {curves.map((c) => (
              <div key={c.id} className="hair-t py-5 flex items-center justify-between gap-4">
                <div>
                  <Link href={`/curve/${c.topic.slug}`} className="heading text-[22px] hover:underline">{c.topic.name}</Link>
                  <div className="label text-ink-60 mt-1">{formatDays(c.duration_days)} in</div>
                  {own && <div className="mt-2"><DeleteButton url={`/api/contributions/${c.id}`} confirmText="Delete this curve? The typical path updates without it." /></div>}
                </div>
                <Sparkline values={c.skill.filter((_, i) => i % Math.ceil(c.skill.length / 24) === 0)} width={110} height={36} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="label text-ink-60 mb-4">Stories · {stories.length}</div>
        {stories.length === 0 ? (
          <p className="text-ink-60">No stories yet.</p>
        ) : (
          <div className="max-w-3xl">
            {stories.map((s) => (
              <div key={s.id} className="hair-t py-5">
                <div className="label text-ink-60">
                  <Link href={`/curve/${s.topic.slug}`} className="text-ink hover:underline">{s.topic.name}</Link> · {readoutTime(s.t_days)} · ♡ {s.likes_count}
                </div>
                <p className="mt-2">{s.text}</p>
                {own && <div className="mt-2"><DeleteButton url={`/api/stories/${s.id}`} confirmText="Delete this story?" /></div>}
              </div>
            ))}
          </div>
        )}
      </section>

      {own && (
        <section className="mt-20 hair-t pt-8">
          <div className="label text-ink-60 mb-2">Danger zone</div>
          <p className="text-[15px] text-ink-60 mb-3 max-w-[48ch]">Deleting your account removes your curves, stories and likes. The typical paths update without you.</p>
          <DeleteButton url="/api/profile" label="Delete my account" confirmText="Delete your account and everything you've added? This can't be undone." after="/" />
        </section>
      )}
    </div>
  );
}
