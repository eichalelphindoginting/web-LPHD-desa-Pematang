import { createSupabaseServerClient } from "@/lib/supabase/server";

const PRODUCT_IMAGE_PATH = /^products\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/i;

async function authorizedClient() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  return { supabase, authorized: !error && Boolean(data?.claims?.sub) };
}

function productImageUrl(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, imagePath: string | null) {
  return imagePath ? supabase.storage.from("lphd-media").getPublicUrl(imagePath).data.publicUrl : null;
}

export async function POST(request: Request) {
  const { supabase, authorized } = await authorizedClient();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Data produk tidak valid." }, { status: 400 }); }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = typeof body.price === "string" ? body.price.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const imagePath = typeof body.imagePath === "string" ? body.imagePath : null;
  if (!name || name.length > 120 || !price || price.length > 80 || description.length > 1500) {
    return Response.json({ error: "Nama (maksimal 120 karakter), harga, dan deskripsi (maksimal 1.500 karakter) wajib diisi." }, { status: 400 });
  }
  if (imagePath && !PRODUCT_IMAGE_PATH.test(imagePath)) return Response.json({ error: "Foto produk tidak valid." }, { status: 400 });

  const { data, error } = await supabase.from("kups_products").insert({ name, price, description, image_path: imagePath }).select("id,name,price,description,image_path,created_at").single();
  if (error) return Response.json({ error: "Produk gagal disimpan. Pastikan migrasi produk KUPS sudah dijalankan." }, { status: 400 });
  return Response.json({ product: { id: data.id, name: data.name, price: data.price, description: data.description, imageSrc: productImageUrl(supabase, data.image_path), createdAt: data.created_at } }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const { supabase, authorized } = await authorizedClient();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Data produk tidak valid." }, { status: 400 }); }

  const id = typeof body.id === "string" ? body.id : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = typeof body.price === "string" ? body.price.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const imagePath = typeof body.imagePath === "string" ? body.imagePath : null;
  if (!id || !name || name.length > 120 || !price || price.length > 80 || description.length > 1500) {
    return Response.json({ error: "Lengkapi nama (maksimal 120 karakter), harga, dan deskripsi (maksimal 1.500 karakter)." }, { status: 400 });
  }
  if (imagePath && !PRODUCT_IMAGE_PATH.test(imagePath)) return Response.json({ error: "Foto produk tidak valid." }, { status: 400 });

  const { data: current, error: readError } = await supabase.from("kups_products").select("image_path").eq("id", id).maybeSingle();
  if (readError) return Response.json({ error: "Data produk gagal dibaca." }, { status: 500 });
  if (!current) return Response.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  const { data, error } = await supabase.from("kups_products").update({ name, price, description, ...(imagePath ? { image_path: imagePath } : {}) }).eq("id", id).select("id,name,price,description,image_path,created_at").single();
  if (error) return Response.json({ error: "Perubahan produk gagal disimpan." }, { status: 400 });
  if (imagePath && current.image_path && current.image_path !== imagePath) await supabase.storage.from("lphd-media").remove([current.image_path]);
  return Response.json({ product: { id: data.id, name: data.name, price: data.price, description: data.description, imageSrc: productImageUrl(supabase, data.image_path), createdAt: data.created_at } }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const { supabase, authorized } = await authorizedClient();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "ID produk tidak ditemukan." }, { status: 400 });
  const { data: product, error: readError } = await supabase.from("kups_products").select("image_path").eq("id", id).maybeSingle();
  if (readError) return Response.json({ error: "Data produk gagal dibaca." }, { status: 500 });
  if (!product) return Response.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  const { error: deleteError } = await supabase.from("kups_products").delete().eq("id", id);
  if (deleteError) return Response.json({ error: "Produk gagal dihapus." }, { status: 500 });
  if (product.image_path) await supabase.storage.from("lphd-media").remove([product.image_path]);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
