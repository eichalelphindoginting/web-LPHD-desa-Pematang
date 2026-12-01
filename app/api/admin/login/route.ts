import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const attempts = new Map<string, { count: number; expiresAt: number }>();

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return Response.json({ error: "Supabase belum dikonfigurasi di .env.local." }, { status: 503 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const current = attempts.get(ip);
  if (current && current.expiresAt > Date.now() && current.count >= 8) return Response.json({ error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." }, { status: 429 });
  let body: { email?: unknown; password?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Format permintaan tidak valid." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return Response.json({ error: "Email dan kata sandi wajib diisi." }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    attempts.set(ip, current && current.expiresAt > Date.now() ? { ...current, count: current.count + 1 } : { count: 1, expiresAt: Date.now() + 15 * 60 * 1000 });
    return Response.json({ error: "Email atau kata sandi salah." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  attempts.delete(ip);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
