import { createSupabaseServerClient } from "@/lib/supabase/server";

const PRODUCT_IMAGE_PATH = /^products\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/i;
const validImagePaths = (value: unknown): value is string[] => Array.isArray(value) && value.length <= 6 && value.every((path) => typeof path === "string" && PRODUCT_IMAGE_PATH.test(path));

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
  const imagePaths = body.imagePaths === undefined ? (typeof body.imagePath === "string" ? [body.imagePath] : []) : body.imagePaths;
  if (!name || name.length > 120 || !price || price.length > 80 || description.length > 1500) {
    return Response.json({ error: "Nama (maksimal 120 karakter), harga, dan deskripsi (maksimal 1.500 karakter) wajib diisi." }, { status: 400 });
  }
  if (!validImagePaths(imagePaths)) return Response.json({ error: "Foto produk tidak valid atau jumlahnya melebihi 6." }, { status: 400 });

  const { data, error } = await supabase.from("kups_products").insert({ name, price, description, image_path: imagePaths[0] ?? null, image_paths: imagePaths }).select("id,name,price,description,image_path,image_paths,created_at").single();
  if (error) return Response.json({ error: "Produk gagal disimpan. Pastikan migrasi produk KUPS sudah dijalankan." }, { status: 400 });
  return Response.json({ product: { id: data.id, name: data.name, price: data.price, description: data.description, imageSrc: productImageUrl(supabase, data.image_path), imageSrcs: (data.image_paths ?? []).map((path: string) => productImageUrl(supabase, path)).filter(Boolean), imagePaths: data.image_paths ?? [], createdAt: data.created_at } }, { status: 201, headers: { "Cache-Control": "no-store" } });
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
  const imagePaths = body.imagePaths === undefined ? (typeof body.imagePath === "string" ? [body.imagePath] : null) : body.imagePaths;
  if (!id || !name || name.length > 120 || !price || price.length > 80 || description.length > 1500) {
    return Response.json({ error: "Lengkapi nama (maksimal 120 karakter), harga, dan deskripsi (maksimal 1.500 karakter)." }, { status: 400 });
  }
  if (imagePaths !== null && !validImagePaths(imagePaths)) return Response.json({ error: "Foto produk tidak valid atau jumlahnya melebihi 6." }, { status: 400 });

  const { data: current, error: readError } = await supabase.from("kups_products").select("image_path,image_paths").eq("id", id).maybeSingle();
  if (readError) return Response.json({ error: "Data produk gagal dibaca." }, { status: 500 });
  if (!current) return Response.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  const oldPaths: string[] = current.image_paths?.length ? current.image_paths : current.image_path ? [current.image_path] : [];
  const nextPaths: string[] = imagePaths ?? oldPaths;
  const { data, error } = await supabase.from("kups_products").update({ name, price, description, image_path: nextPaths[0] ?? null, image_paths: nextPaths }).eq("id", id).select("id,name,price,description,image_path,image_paths,created_at").single();
  if (error) return Response.json({ error: "Perubahan produk gagal disimpan." }, { status: 400 });
  const removedPaths = oldPaths.filter((path) => !nextPaths.includes(path));
  if (removedPaths.length) await supabase.storage.from("lphd-media").remove(removedPaths);
  return Response.json({ product: { id: data.id, name: data.name, price: data.price, description: data.description, imageSrc: productImageUrl(supabase, data.image_path), imageSrcs: (data.image_paths ?? []).map((path: string) => productImageUrl(supabase, path)).filter(Boolean), imagePaths: data.image_paths ?? [], createdAt: data.created_at } }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const { supabase, authorized } = await authorizedClient();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "ID produk tidak ditemukan." }, { status: 400 });
  const { data: product, error: readError } = await supabase.from("kups_products").select("image_path,image_paths").eq("id", id).maybeSingle();
  if (readError) return Response.json({ error: "Data produk gagal dibaca." }, { status: 500 });
  if (!product) return Response.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  const { error: deleteError } = await supabase.from("kups_products").delete().eq("id", id);
  if (deleteError) return Response.json({ error: "Produk gagal dihapus." }, { status: 500 });
  const imagePaths: string[] = product.image_paths?.length ? product.image_paths : product.image_path ? [product.image_path] : [];
  if (imagePaths.length) await supabase.storage.from("lphd-media").remove(imagePaths);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
