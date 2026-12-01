import { createSupabaseServerClient } from "@/lib/supabase/server";

async function isAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  return { supabase, authorized: !error && Boolean(data?.claims?.sub) };
}

export async function POST(request: Request) {
  const { supabase, authorized } = await isAdmin();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Format berita tidak valid." }, { status: 400 }); }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const excerpt = typeof body.excerpt === "string" ? body.excerpt.trim() : "";
  const text = typeof body.body === "string" ? body.body.trim() : "";
  const coverPhotoId = typeof body.coverPhotoId === "string" && body.coverPhotoId ? body.coverPhotoId : null;
  if (!title || title.length > 120 || !excerpt || excerpt.length > 300 || !text || text.length > 12000) {
    return Response.json({ error: "Judul, ringkasan, dan isi wajib diisi. Batas: judul 120, ringkasan 300, isi 12.000 karakter." }, { status: 400 });
  }
  const { data, error } = await supabase.from("news").insert({ title, excerpt, body: text, status: "published", cover_photo_id: coverPhotoId }).select("id,title,excerpt,body,published_at,cover_photo_id").single();
  if (error) return Response.json({ error: "Berita gagal disimpan. Pastikan tabel Supabase sudah dibuat dan izin admin aktif." }, { status: 400 });
  const news = { id: data.id, title: data.title, excerpt: data.excerpt, body: data.body, publishedAt: data.published_at, coverPhotoId: data.cover_photo_id };
  return Response.json({ news }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const { supabase, authorized } = await isAdmin();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "ID berita tidak ditemukan." }, { status: 400 });
  const { error } = await supabase.from("news").delete().eq("id", id);
  if (error) return Response.json({ error: "Berita tidak dapat dihapus." }, { status: 500 });
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
