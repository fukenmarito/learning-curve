import "server-only";
import { SUPABASE_ENABLED } from "../supabase/env";
import type { DB } from "./types";

let db: DB | null = null;

export async function getDB(): Promise<DB> {
  if (db) return db;
  if (SUPABASE_ENABLED) {
    const { supabaseDB } = await import("./supabase");
    db = supabaseDB;
  } else if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { blobDB } = await import("./blob");
    db = blobDB;
  } else {
    const { localDB } = await import("./local");
    db = localDB;
  }
  return db;
}

export const LOCAL_MODE = !SUPABASE_ENABLED;
