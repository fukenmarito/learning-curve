import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_SERVICE_KEY, SUPABASE_URL } from "./env";

let client: SupabaseClient | null = null;

/** Service-role client. Server only. Never import from a client component. */
export function adminClient(): SupabaseClient {
  if (!client) {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) throw new Error("Supabase service role is not configured");
    client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  }
  return client;
}
