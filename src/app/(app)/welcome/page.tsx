import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { slugify } from "@/lib/words";

export const metadata = { title: "Welcome" };
export const dynamic = "force-dynamic";

async function saveProfile(formData: FormData) {
  "use server";
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const next = String(formData.get("next") ?? "/");
  const display_name = String(formData.get("display_name") ?? "").trim().slice(0, 40);
  let username = slugify(String(formData.get("username") ?? "") || display_name).replace(/-/g, "");
  const instagram = String(formData.get("instagram") ?? "").trim().replace(/^@/, "").slice(0, 40) || null;
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 200) || null;
  const link = String(formData.get("link") ?? "").trim().slice(0, 200) || null;
  const show_details = formData.get("show_details") === "on";
  if (display_name.length < 2) redirect(`/welcome?err=name&next=${encodeURIComponent(next)}`);
  if (username.length < 2) username = "person" + Math.random().toString(36).slice(2, 7);
  const db = await getDB();
  const taken = await db.getProfileByUsername(username);
  if (taken && taken.id !== user.id) redirect(`/welcome?err=taken&next=${encodeURIComponent(next)}`);
  await db.upsertProfile({ id: user.id, username, display_name, bio, instagram, link, show_details });
  redirect(next);
}

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string; err?: string }> }) {
  const { next = "/", err } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(`/welcome?next=${next}`)}`);
  const p = user.profile;
  return (
    <div className="gutter pt-16 max-w-xl">
      <div className="label text-ink-60 mb-3">{p ? "Your profile" : "Welcome"}</div>
      <h1 className="heading text-[clamp(32px,5vw,56px)] mb-3">{p ? "Edit your details." : "What should we call you?"}</h1>
      <p className="text-ink-60 mb-10 max-w-[44ch]">A name is enough. Add your Instagram if you&apos;d like people on the same curve to be able to reach you.</p>
      <form action={saveProfile} className="grid gap-6">
        <input type="hidden" name="next" value={next} />
        <label className="grid gap-1">
          <span className="label text-ink-60">Name</span>
          <input className="input" name="display_name" defaultValue={p?.display_name ?? ""} required maxLength={40} autoFocus />
        </label>
        <label className="grid gap-1">
          <span className="label text-ink-60">Username (for your page)</span>
          <input className="input" name="username" defaultValue={p?.username ?? ""} maxLength={30} placeholder="leave blank to make one from your name" />
        </label>
        <label className="grid gap-1">
          <span className="label text-ink-60">Instagram (optional)</span>
          <input className="input" name="instagram" defaultValue={p?.instagram ?? ""} placeholder="@handle" maxLength={40} />
        </label>
        <label className="grid gap-1">
          <span className="label text-ink-60">Short bio (optional)</span>
          <input className="input" name="bio" defaultValue={p?.bio ?? ""} maxLength={200} />
        </label>
        <label className="grid gap-1">
          <span className="label text-ink-60">One other link (optional)</span>
          <input className="input" name="link" type="url" defaultValue={p?.link ?? ""} placeholder="https://" maxLength={200} />
        </label>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" name="show_details" defaultChecked={p?.show_details ?? true} className="accent-ink" />
          Show a small line like &ldquo;started at 24 · 3 years in&rdquo; on my stories
        </label>
        {err === "name" && <p className="label text-red">A name needs at least 2 characters.</p>}
        {err === "taken" && <p className="label text-red">That username is taken. Try another.</p>}
        <div className="flex items-center gap-6">
          <button className="btn">{p ? "Save" : "Done →"}</button>
        </div>
      </form>
      {p && (
        <form action="/auth/signout" method="post" className="mt-10 hair-t pt-6">
          <button className="arrow-link text-ink-60">Sign out →</button>
        </form>
      )}
    </div>
  );
}
