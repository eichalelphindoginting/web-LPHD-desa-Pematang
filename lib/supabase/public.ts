import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

export function createSupabasePublicClient() {
  const { url, key } = getSupabaseConfig();
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
