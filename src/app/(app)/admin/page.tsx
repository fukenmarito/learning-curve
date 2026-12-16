import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { getDB } from "@/lib/db";
import { invalidate } from "@/lib/cache";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

async function guard() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.email)) notFound();
  return user;
}

async function act(formData: FormData) {
  "use server";
  await guard();
  const db = await getDB();
  const action = String(formData.get("action"));
  const type = String(formData.get("type")) as "topic" | "story";
  const id = String(formData.get("id"));
  if (action === "hide") await db.adminSetHidden(type, id, true);
  if (action === "restore") await db.adminSetHidden(type, id, false);
  if (action === "delete") await db.adminDelete(type, id);
  if (action === "merge") await db.adminMergeTopics(id, String(formData.get("into")));
  invalidate("topics:");
  invalidate("crowd:");
  revalidatePath("/admin");
}

export default async function Admin() {
  await guard();
  const db = await getDB();
  const [{ topics, stories }, all] = await Promise.all([db.adminListReported(), db.adminListTopics()]);
  return (
    <div className="gutter pt-16">
      <div className="label text-ink-60 mb-3">Admin · reports</div>
      <h1 className="heading text-[clamp(32px,5vw,56px)] mb-12">Things people flagged.</h1>

      <section className="mb-16">
        <div className="label text-ink-60 mb-4">Topics · {topics.length}</div>
        {topics.length === 0 && <p className="text-ink-60">Nothing here.</p>}
        {topics.map((t) => (
          <div key={t.id} className="hair-t py-4 flex flex-wrap items-center gap-6">
            <div className="flex-1 min-w-[200px]">
              <Link href={`/curve/${t.slug}`} className="heading text-[20px] hover:underline">{t.name}</Link>
              <div className="label text-ink-60 mt-1">{t.report_count} reports · {t.hidden ? "hidden" : "visible"}</div>
            </div>
            <Actions type="topic" id={t.id} hidden={t.hidden} />
          </div>
        ))}
      </section>

      <section className="mb-16">
        <div className="label text-ink-60 mb-4">Stories · {stories.length}</div>
        {stories.length === 0 && <p className="text-ink-60">Nothing here.</p>}
        {stories.map((s) => (
          <div key={s.id} className="hair-t py-4 flex flex-wrap items-center gap-6">
            <div className="flex-1 min-w-[200px]">
              <p className="text-[16px]">{s.text}</p>
              <div className="label text-ink-60 mt-1">{s.author?.display_name ?? "?"} · {s.report_count} reports · {s.hidden ? "hidden" : "visible"}</div>
            </div>
            <Actions type="story" id={s.id} hidden={s.hidden} />
          </div>
        ))}
      </section>

      <section className="max-w-2xl">
        <div className="label text-ink-60 mb-4">Merge duplicate topics</div>
        <form action={act} className="grid sm:grid-cols-[1fr_auto_1fr_auto] gap-4 items-end">
          <input type="hidden" name="action" value="merge" />
          <input type="hidden" name="type" value="topic" />
          <label className="grid gap-1">
            <span className="label text-ink-60">Merge this</span>
            <select name="id" className="input">{all.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </label>
          <span className="pb-3">→</span>
          <label className="grid gap-1">
            <span className="label text-ink-60">into this</span>
            <select name="into" className="input">{all.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </label>
          <button className="btn btn-sm">Merge</button>
        </form>
        <p className="label text-ink-60 mt-3">Curves and stories move across; the merged name becomes an alias.</p>
      </section>
    </div>
  );
}

function Actions({ type, id, hidden }: { type: "topic" | "story"; id: string; hidden: boolean }) {
  return (
    <div className="flex gap-2">
      <form action={act}>
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="action" value={hidden ? "restore" : "hide"} />
        <button className="chip">{hidden ? "Restore" : "Hide"}</button>
      </form>
      <form action={act}>
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="action" value="delete" />
        <button className="chip">Delete</button>
      </form>
    </div>
  );
}
