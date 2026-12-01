import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_PHOTO_SIZE = 8 * 1024 * 1024;

function imageType(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { extension: "jpg", contentType: "image/jpeg" };
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { extension: "png", contentType: "image/png" };
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return { extension: "webp", contentType: "image/webp" };
  return null;
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims?.sub) return Response.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  let form: FormData;
  try { form = await request.formData(); } catch { return Response.json({ error: "Formulir foto tidak valid." }, { status: 400 }); }
  const file = form.get("photo");
  const alt = typeof form.get("alt") === "string" ? String(form.get("alt")).trim() : "";
  if (!(file instanceof File) || !file.size || file.size > MAX_PHOTO_SIZE) return Response.json({ error: "Pilih foto JPG, PNG, atau WebP maksimal 8 MB." }, { status: 400 });
  if (!alt || alt.length > 180) return Response.json({ error: "Deskripsi foto wajib diisi (maksimal 180 karakter)." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = imageType(bytes);
  if (!detected) return Response.json({ error: "Format foto tidak dikenali. Gunakan JPG, PNG, atau WebP." }, { status: 400 });

  const storagePath = `${randomUUID()}.${detected.extension}`;
  const { error: uploadError } = await supabase.storage.from("lphd-media").upload(storagePath, bytes, { contentType: detected.contentType, upsert: false });
  if (uploadError) return Response.json({ error: "Foto gagal diunggah. Pastikan migrasi dan bucket Storage sudah disiapkan." }, { status: 400 });
  const { data, error } = await supabase.from("photos").insert({ storage_path: storagePath, alt }).select("id,storage_path,alt,uploaded_at").single();
  if (error) {
    await supabase.storage.from("lphd-media").remove([storagePath]);
    return Response.json({ error: "Foto terunggah tetapi informasinya gagal disimpan." }, { status: 500 });
  }
  const photo = { id: data.id, fileName: data.storage_path, src: supabase.storage.from("lphd-media").getPublicUrl(data.storage_path).data.publicUrl, alt: data.alt, uploadedAt: data.uploaded_at };
  return Response.json({ photo }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
