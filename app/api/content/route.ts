import { createSupabasePublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  if (!isSupabaseConfigured()) return Response.json({ error: "Supabase belum dikonfigurasi." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  try {
    const supabase = createSupabasePublicClient();
    const [{ data: news, error: newsError }, { data: photos, error: photosError }, { data: species, error: speciesError }, { data: products, error: productsError }] = await Promise.all([
      supabase.from("news").select("id,title,excerpt,body,published_at,cover_photo_id").eq("status", "published").order("published_at", { ascending: false }),
      supabase.from("photos").select("id,storage_path,alt,uploaded_at").order("uploaded_at", { ascending: false }),
      supabase.from("species").select("id,category,name,description,iucn_status,image_paths,created_at").order("created_at", { ascending: false }),
      supabase.from("kups_products").select("id,name,price,description,image_path,image_paths,created_at").order("created_at", { ascending: false }),
    ]);
    if (newsError || photosError || speciesError) throw newsError ?? photosError ?? speciesError;
    const mappedPhotos = (photos ?? []).map((photo) => ({
      id: photo.id,
      fileName: photo.storage_path.split("/").at(-1) ?? photo.storage_path,
      src: supabase.storage.from("lphd-media").getPublicUrl(photo.storage_path).data.publicUrl,
      alt: photo.alt,
      uploadedAt: photo.uploaded_at,
    }));
    return Response.json({
      news: (news ?? []).map((item) => ({ id: item.id, title: item.title, excerpt: item.excerpt, body: item.body, publishedAt: item.published_at, coverPhotoId: item.cover_photo_id })),
      photos: mappedPhotos,
      species: (species ?? []).map((item) => ({
        id: item.id,
        category: item.category,
        name: item.name,
        description: item.description,
        iucnStatus: item.iucn_status,
        images: (item.image_paths ?? []).map((storagePath: string, index: number) => ({
          src: supabase.storage.from("lphd-media").getPublicUrl(storagePath).data.publicUrl,
          alt: `${item.name} — foto ${index + 1}`,
        })),
        createdAt: item.created_at,
      })),
      products: (productsError ? [] : products ?? []).map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        description: item.description,
        imageSrc: item.image_path ? supabase.storage.from("lphd-media").getPublicUrl(item.image_path).data.publicUrl : null,
        imageSrcs: (item.image_paths?.length ? item.image_paths : item.image_path ? [item.image_path] : []).map((path: string) => supabase.storage.from("lphd-media").getPublicUrl(path).data.publicUrl),
        imagePaths: item.image_paths?.length ? item.image_paths : item.image_path ? [item.image_path] : [],
        createdAt: item.created_at,
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Konten belum tersedia. Pastikan migrasi database Supabase sudah dijalankan." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
