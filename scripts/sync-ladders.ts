/** Supabase only: insert the starter ladders from src/lib/ladders.ts for any topic that has no markers yet. */
import { scriptDB } from "./db";
import { LADDERS } from "../src/lib/ladders";
import { markersFromSeeds } from "../src/lib/db/local";

async function main() {
  const { mode } = await scriptDB();
  if (mode !== "supabase") {
    console.log("Local and Blob modes seed ladders on their own. Nothing to do.");
    return;
  }
  const { adminClient } = await import("../src/lib/supabase/admin");
  const sb = adminClient();
  for (const [slug, seeds] of Object.entries(LADDERS)) {
    const { data: t } = await sb.from("topics").select("id").eq("slug", slug).maybeSingle();
    if (!t) continue;
    const { count } = await sb.from("markers").select("id", { count: "exact", head: true }).eq("topic_id", t.id);
    if (count) continue;
    const rows = markersFromSeeds(t.id, slug, seeds, true).map((m) => { const { created_at, ...rest } = m; void created_at; return rest; });
    const { error } = await sb.from("markers").insert(rows);
    if (error) throw error;
    console.log(`${slug}: ${rows.length} markers`);
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
