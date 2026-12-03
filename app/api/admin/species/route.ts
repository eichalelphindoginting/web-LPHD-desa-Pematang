import { createSupabaseServerClient } from "@/lib/supabase/server";

const IUCN_STATUSES = new Set(["EX", "EW", "CR", "EN", "VU", "NT", "LC", "DD", "NE"]);
const SPECIES_PATH = /^species\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/i;

async function authorizedClient() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  return { supabase, authorized: !error && Boolean(data?.claims?.sub) };
}

export async function POST(request: Request) {
  const { supabase, authorized } = await authorizedClient();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return Response.json({ error: "Data spesies tidak valid." }, { status: 400 }); }
  const category = body.category === "flora" || body.category === "fauna" ? body.category : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const iucnStatus = typeof body.iucnStatus === "string" ? body.iucnStatus : "";
  const imagePaths = Array.isArray(body.imagePaths) ? body.imagePaths.filter((path): path is string => typeof path === "string") : [];

  if (!category || !name || name.length > 120 || !description || description.length > 3000 || !IUCN_STATUSES.has(iucnStatus)) {
    return Response.json({ error: "Lengkapi kategori, nama, deskripsi (maksimal 3.000 karakter), dan status IUCN." }, { status: 400 });
  }
  if (imagePaths.length > 6 || imagePaths.some((path) => !SPECIES_PATH.test(path)) || new Set(imagePaths).size !== imagePaths.length) {
    return Response.json({ error: "Foto spesies tidak valid. Pilih maksimal 6 gambar JPG, PNG, atau WebP." }, { status: 400 });
  }

  const { data, error } = await supabase.from("species").insert({
    category,
    name,
    description,
    iucn_status: iucnStatus,
    image_paths: imagePaths,
  }).select("id,category,name,description,iucn_status,image_paths,created_at").single();

  if (error) {
    return Response.json({ error: error.code === "23505" ? "Nama spesies ini sudah terdaftar pada kategori tersebut." : "Spesies gagal disimpan. Pastikan migrasi Supabase terbaru sudah dijalankan." }, { status: 400 });
  }

  const species = {
    id: data.id,
    category: data.category,
    name: data.name,
    description: data.description,
    iucnStatus: data.iucn_status,
    images: data.image_paths.map((path: string, index: number) => ({
      src: supabase.storage.from("lphd-media").getPublicUrl(path).data.publicUrl,
      alt: `${data.name} — foto ${index + 1}`,
    })),
    createdAt: data.created_at,
  };
  return Response.json({ species }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const { supabase, authorized } = await authorizedClient();
  if (!authorized) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "ID spesies tidak ditemukan." }, { status: 400 });

  const { data: species, error: readError } = await supabase.from("species").select("image_paths").eq("id", id).maybeSingle();
  if (readError) return Response.json({ error: "Data spesies gagal dibaca." }, { status: 500 });
  if (!species) return Response.json({ error: "Data spesies tidak ditemukan." }, { status: 404 });

  const { error: deleteError } = await supabase.from("species").delete().eq("id", id);
  if (deleteError) return Response.json({ error: "Spesies gagal dihapus." }, { status: 500 });
  if (species.image_paths.length) await supabase.storage.from("lphd-media").remove(species.image_paths);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
