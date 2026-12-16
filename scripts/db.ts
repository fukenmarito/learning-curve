import { loadEnv } from "./env";
loadEnv();
import type { DB } from "../src/lib/db/types";

export async function scriptDB(): Promise<{ db: DB; mode: "supabase" | "local" }> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { supabaseDB } = await import("../src/lib/db/supabase");
    return { db: supabaseDB, mode: "supabase" };
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { blobDB } = await import("../src/lib/db/blob");
    return { db: blobDB, mode: "local" };
  }
  const { localDB } = await import("../src/lib/db/local");
  return { db: localDB, mode: "local" };
}
