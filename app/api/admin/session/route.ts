import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) return Response.json({ configured: false, loggedIn: false }, { headers: { "Cache-Control": "no-store" } });
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  return Response.json({ configured: true, loggedIn: Boolean(data?.claims?.sub) }, { headers: { "Cache-Control": "no-store" } });
}
