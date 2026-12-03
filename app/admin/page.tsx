"use client";

import { FormEvent, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AdminPhoto = { id: string; src: string; alt: string; uploadedAt: string };
type AdminNews = { id: string; title: string; excerpt: string; body: string; publishedAt: string; coverPhotoId: string | null };
type AdminSpecies = { id: string; category: "flora" | "fauna"; name: string; description: string; iucnStatus: string; images: { src: string; alt: string }[]; createdAt: string };
type AdminProduct = { id: string; name: string; price: string; description: string; imageSrc: string | null; imageSrcs: string[]; imagePaths: string[]; createdAt: string };

const iucnStatuses = [
  ["EX", "Punah"], ["EW", "Punah di Alam Liar"], ["CR", "Kritis"], ["EN", "Genting"], ["VU", "Rentan"],
  ["NT", "Hampir Terancam"], ["LC", "Risiko Rendah"], ["DD", "Data Kurang"], ["NE", "Belum Dievaluasi"],
] as const;

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"news" | "flora" | "fauna" | "products">("news");
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [configured, setConfigured] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [news, setNews] = useState<AdminNews[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [species, setSpecies] = useState<AdminSpecies[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const visibleSpecies = activeTab === "news" || activeTab === "products" ? [] : species.filter((item) => item.category === activeTab);

  async function loadContent() {
    const response = await fetch("/api/content", { cache: "no-store" });
    if (!response.ok) throw new Error("Konten situs gagal dimuat.");
    const data = await response.json();
    setNews(data.news ?? []);
    setPhotos(data.photos ?? []);
    setSpecies(data.species ?? []);
    setProducts(data.products ?? []);
  }

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((status) => {
        setConfigured(status.configured);
        setLoggedIn(status.loggedIn);
        if (status.loggedIn) return loadContent();
      })
      .catch(() => setError("Server tidak dapat dihubungi."));
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Login gagal.");
      setPassword(""); setLoggedIn(true); setMessage("Login berhasil."); await loadContent();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Login gagal."); }
    finally { setBusy(false); }
  }

  async function publishNews(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      let coverPhotoId = String(form.get("coverPhotoId") ?? "") || null;
      const photo = form.get("photo");
      if (photo instanceof File && photo.size > 0) {
        const alt = String(form.get("photoAlt") ?? "").trim();
        if (!alt) throw new Error("Tambahkan deskripsi foto agar aksesibilitasnya terjaga.");
        const uploadForm = new FormData();
        uploadForm.set("photo", photo);
        uploadForm.set("alt", alt);
        const uploadResponse = await fetch("/api/admin/photos", { method: "POST", body: uploadForm });
        const uploaded = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploaded.error || "Foto sampul gagal diunggah.");
        coverPhotoId = uploaded.photo.id;
      }
      const payload = { title: form.get("title"), excerpt: form.get("excerpt"), body: form.get("body"), coverPhotoId };
      const response = await fetch("/api/admin/news", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Berita gagal disimpan.");
      formElement.reset(); await loadContent(); setMessage("Berita berhasil diterbitkan beserta foto sampulnya.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Berita gagal disimpan."); }
    finally { setBusy(false); }
  }

  async function deleteNews(id: string) {
    if (!window.confirm("Hapus berita ini dari situs?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/news?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Berita gagal dihapus.");
      await loadContent(); setMessage("Berita telah dihapus.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Berita gagal dihapus."); }
    finally { setBusy(false); }
  }

  async function publishSpecies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const files = form.getAll("speciesImages").filter((value): value is File => value instanceof File && value.size > 0);
    const uploadedPaths: string[] = [];
    let saved = false;
    try {
      if (files.length > 6) throw new Error("Pilih maksimal 6 gambar untuk satu spesies.");
      if (files.some((file) => file.size > 8 * 1024 * 1024)) throw new Error("Ukuran setiap foto maksimal 8 MB.");

      const supabase = createSupabaseBrowserClient();
      for (const file of files) {
        const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
        let extension = "";
        if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) extension = "jpg";
        else if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) extension = "png";
        else if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") extension = "webp";
        if (!extension) throw new Error("Gunakan foto JPG, PNG, atau WebP yang valid.");
        const path = `species/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("lphd-media").upload(path, file, { contentType: `image/${extension === "jpg" ? "jpeg" : extension}`, upsert: false });
        if (uploadError) throw new Error("Foto gagal diunggah. Pastikan migrasi Storage sudah dijalankan dan Anda login sebagai admin.");
        uploadedPaths.push(path);
      }

      const payload = {
        category: form.get("category"),
        name: form.get("name"),
        description: form.get("description"),
        iucnStatus: form.get("iucnStatus"),
        imagePaths: uploadedPaths,
      };
      const response = await fetch("/api/admin/species", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Spesies gagal disimpan.");
      saved = true;
      formElement.reset(); setMessage("Data flora/fauna berhasil ditambahkan.");
      try { await loadContent(); } catch { setError("Data tersimpan, tetapi daftar belum dimuat ulang. Muat ulang halaman admin."); }
    } catch (cause) {
      if (!saved && uploadedPaths.length) {
        try { await createSupabaseBrowserClient().storage.from("lphd-media").remove(uploadedPaths); } catch { /* Bersihkan upload berikutnya dari Storage jika jaringan sedang terputus. */ }
      }
      setError(cause instanceof Error ? cause.message : "Data spesies gagal disimpan.");
    } finally { setBusy(false); }
  }

  async function deleteSpecies(id: string) {
    if (!window.confirm("Hapus data spesies ini beserta foto-fotonya?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/species?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Spesies gagal dihapus.");
      await loadContent(); setMessage("Data spesies dan foto-fotonya telah dihapus.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Spesies gagal dihapus."); }
    finally { setBusy(false); }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const files = form.getAll("productImages").filter((entry): entry is File => entry instanceof File && entry.size > 0);
    const uploadedPaths: string[] = [];
    let saved = false;
    try {
      if (files.some((file) => file.size > 8 * 1024 * 1024)) throw new Error("Ukuran setiap foto produk maksimal 8 MB.");
      const existingPaths = editingProduct?.imagePaths ?? [];
      const newPaths: string[] = [];
      for (const file of files) {
        const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
        let extension = "";
        if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) extension = "jpg";
        else if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) extension = "png";
        else if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") extension = "webp";
        if (!extension) throw new Error("Gunakan foto JPG, PNG, atau WebP yang valid.");
        const imagePath = `products/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await createSupabaseBrowserClient().storage.from("lphd-media").upload(imagePath, file, { contentType: `image/${extension === "jpg" ? "jpeg" : extension}`, upsert: false });
        if (uploadError) throw new Error("Foto produk gagal diunggah. Pastikan Anda login sebagai admin dan migrasi Storage sudah dijalankan.");
        uploadedPaths.push(imagePath);
        newPaths.push(imagePath);
      }
      const imagePaths = [...existingPaths, ...newPaths];
      if (imagePaths.length > 6) throw new Error("Maksimal 6 foto untuk setiap produk.");
      const payload = { id: editingProduct?.id, name: form.get("name"), price: form.get("price"), description: form.get("description"), imagePaths };
      const response = await fetch("/api/admin/products", { method: editingProduct ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Produk gagal disimpan.");
      saved = true;
      formElement.reset(); setEditingProduct(null); setMessage(editingProduct ? "Perubahan produk berhasil disimpan." : "Produk berhasil ditambahkan.");
      try { await loadContent(); } catch { setError("Produk tersimpan, tetapi daftar belum dimuat ulang. Muat ulang halaman admin."); }
    } catch (cause) {
      if (!saved && uploadedPaths.length) {
        try { await createSupabaseBrowserClient().storage.from("lphd-media").remove(uploadedPaths); } catch { /* File yatim dapat dibersihkan dari Supabase Storage bila jaringan pulih. */ }
      }
      setError(cause instanceof Error ? cause.message : "Produk gagal disimpan.");
    } finally { setBusy(false); }
  }

  async function deleteProduct(id: string) {
    if (!window.confirm("Hapus produk ini beserta fotonya?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Produk gagal dihapus.");
      if (editingProduct?.id === id) setEditingProduct(null);
      await loadContent(); setMessage("Produk berhasil dihapus.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Produk gagal dihapus."); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setLoggedIn(false); setNews([]); setPhotos([]); setSpecies([]); setProducts([]); setMessage("");
  }

  if (loggedIn === null) return <main className="admin-loading">Memuat halaman admin…</main>;
  if (!loggedIn) return <main className="admin-shell"><section className="admin-login-card">
    <a className="admin-back" href="/">← Kembali ke situs</a><span className="eyebrow">AREA PENGELOLA</span><h1>Login admin</h1><p>Masuk untuk menerbitkan berita LPHD Desa Pematang.</p>
    {!configured && <div className="admin-alert error">Supabase belum dikonfigurasi. Isi URL proyek dan publishable key di .env.local, lalu mulai ulang server.</div>}
    {error && <div className="admin-alert error">{error}</div>}
    <form className="admin-form" onSubmit={login}><label>Email admin<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Kata sandi<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button className="button button-dark" disabled={busy || !configured}>{busy ? "Memeriksa…" : "Masuk ke admin"} <span>↗</span></button></form>
  </section></main>;

  return <main className="admin-shell"><div className="admin-dashboard">
    <header className="admin-topbar"><a className="admin-back" href="/">← Lihat situs</a><div><span className="eyebrow">LPHD DESA PEMATANG</span><h1>Ruang admin</h1></div><button className="admin-logout" onClick={logout}>Keluar ↗</button></header>
    {message && <div className="admin-alert success">{message}</div>}{error && <div className="admin-alert error">{error}</div>}
    <div className="admin-tabs" role="tablist" aria-label="Pilih pengelolaan konten">
      <button type="button" role="tab" aria-selected={activeTab === "news"} className={activeTab === "news" ? "active" : ""} onClick={() => { setActiveTab("news"); setError(""); setMessage(""); }}>Berita <span>{news.length}</span></button>
      <button type="button" role="tab" aria-selected={activeTab === "flora"} className={activeTab === "flora" ? "active" : ""} onClick={() => { setActiveTab("flora"); setError(""); setMessage(""); }}>Flora <span>{species.filter((item) => item.category === "flora").length}</span></button>
      <button type="button" role="tab" aria-selected={activeTab === "fauna"} className={activeTab === "fauna" ? "active" : ""} onClick={() => { setActiveTab("fauna"); setError(""); setMessage(""); }}>Fauna <span>{species.filter((item) => item.category === "fauna").length}</span></button>
      <button type="button" role="tab" aria-selected={activeTab === "products"} className={activeTab === "products" ? "active" : ""} onClick={() => { setActiveTab("products"); setError(""); setMessage(""); }}>Produk KUPS <span>{products.length}</span></button>
    </div>
    {activeTab === "news" ? <div className="admin-content-grid">
      <section className="admin-panel"><span className="eyebrow">PUBLIKASI BARU</span><h2>Tulis berita</h2><p className="admin-panel-copy">Kelola artikel berita yang ditampilkan pada bagian Berita di beranda.</p><form className="admin-form admin-news-form" onSubmit={publishNews}>
        <label>Judul berita<input name="title" required maxLength={120} placeholder="Contoh: Kegiatan penanaman pohon" /></label>
        <label>Ringkasan<textarea name="excerpt" required maxLength={300} rows={3} placeholder="Ringkasan singkat berita" /></label>
        <label>Isi berita<textarea name="body" required maxLength={12000} rows={8} placeholder="Tulis isi berita..." /></label>
        <label>Unggah foto sampul<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        <label>Deskripsi foto<input name="photoAlt" maxLength={180} placeholder="Deskripsi foto" /></label>
        {photos.length > 0 && <label>Atau pilih foto sebelumnya<select name="coverPhotoId" defaultValue=""><option value="">Gunakan foto yang diunggah di atas / tanpa sampul</option>{photos.map((photo) => <option key={photo.id} value={photo.id}>{photo.alt}</option>)}</select></label>}
        <small className="admin-help">Foto JPG, PNG, atau WebP maksimal 8 MB.</small>
        <button className="button button-dark" disabled={busy}>{busy ? "Menyimpan berita..." : "Terbitkan berita"}</button>
      </form></section>
      <section className="admin-panel"><span className="eyebrow">PUBLIKASI</span><h2>Daftar berita <small>({news.length})</small></h2>{news.length ? <div className="admin-news-list">{news.map((item) => {
        const cover = photos.find((photo) => photo.id === item.coverPhotoId);
        return <article className="admin-news-item" key={item.id}>{cover && <img src={cover.src} alt={cover.alt} width={120} height={90} />}<div><h3>{item.title}</h3><p>{item.excerpt}</p><small>{new Date(item.publishedAt).toLocaleDateString("id-ID", { dateStyle: "long" })}</small></div><button onClick={() => deleteNews(item.id)} disabled={busy} aria-label={`Hapus ${item.title}`}>Hapus</button></article>;
      })}</div> : <p className="admin-empty">Belum ada berita. Berita yang diterbitkan akan tampil di beranda.</p>}</section>
    </div> : activeTab === "products" ? <div className="admin-content-grid admin-product-grid">
      <section className="admin-panel"><span className="eyebrow">HASIL KUPS DAMAR BUJUNG</span><h2>{editingProduct ? "Edit produk" : "Tambah produk"}</h2><p className="admin-panel-copy">Kelola nama, harga, deskripsi, dan foto produk yang tampil pada bagian hasil KUPS di beranda.</p>
        <form className="admin-form" onSubmit={saveProduct} key={editingProduct?.id ?? "new-product"}>
          <label>Nama produk<input name="name" required maxLength={120} defaultValue={editingProduct?.name ?? ""} placeholder="Contoh: Madu Trigona" /></label>
          <label>Harga<input name="price" required maxLength={80} defaultValue={editingProduct?.price ?? ""} placeholder="Contoh: Rp 100.000 atau Hubungi kami" /></label>
          <label>Deskripsi<textarea name="description" maxLength={1500} rows={4} defaultValue={editingProduct?.description ?? ""} placeholder="Jelaskan produk, ukuran, atau manfaatnya" /></label>
          <label>Foto produk (boleh pilih beberapa)<input name="productImages" type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
          {editingProduct?.imageSrcs.length ? <div className="admin-product-current-images">{editingProduct.imageSrcs.map((src, index) => <img key={src} src={src} alt={`Foto ${editingProduct.name} ${index + 1}`} />)}<span>{editingProduct.imageSrcs.length} foto saat ini; foto baru akan ditambahkan.</span></div> : null}
          <small className="admin-help">Pilih hingga 6 foto per produk, maksimal 8 MB per foto. Saat mengedit, foto yang dipilih akan ditambahkan.</small>
          <div className="admin-product-form-actions"><button className="button button-dark" disabled={busy}>{busy ? "Menyimpan..." : editingProduct ? "Simpan perubahan" : "Tambah produk"}</button>{editingProduct && <button type="button" className="admin-cancel-edit" onClick={() => setEditingProduct(null)} disabled={busy}>Batal edit</button>}</div>
        </form>
      </section>
      <section className="admin-panel"><span className="eyebrow">DITAMPILKAN DI BERANDA</span><h2>Hasil KUPS <small>({products.length})</small></h2>
        {products.length ? <div className="admin-product-list">{products.map((product) => <article className="admin-product-item" key={product.id}>
          {product.imageSrc && <img src={product.imageSrc} alt={`Foto ${product.name}`} />}
          <div><h3>{product.name}</h3><strong>{product.price}</strong>{product.description && <p>{product.description}</p>}</div>
          <div className="admin-product-actions"><button type="button" onClick={() => { setEditingProduct(product); setError(""); setMessage(""); }} disabled={busy}>Edit</button><button type="button" onClick={() => deleteProduct(product.id)} disabled={busy}>Hapus</button></div>
        </article>)}</div> : <p className="admin-empty">Belum ada hasil KUPS yang dikelola admin. Tambahkan produk melalui formulir ini.</p>}
      </section>
    </div> : <div className="admin-content-grid admin-species-grid">
      <section className="admin-panel"><span className="eyebrow">KEANEKARAGAMAN HAYATI</span><h2>Tambah {activeTab === "flora" ? "flora" : "fauna"}</h2><p className="admin-panel-copy">Data yang ditambahkan di sini akan tampil pada halaman {activeTab === "flora" ? "Flora" : "Fauna"}. Isi status IUCN dan unggah hingga 6 foto untuk slideshow.</p>
        <form className="admin-form" onSubmit={publishSpecies} key={activeTab}>
          <input type="hidden" name="category" value={activeTab} />
          <label>Nama spesies<input name="name" required maxLength={120} placeholder={activeTab === "flora" ? "Contoh: Anggrek hutan" : "Contoh: Rangkong badak"} /></label>
          <label>Deskripsi<textarea name="description" required maxLength={3000} rows={5} placeholder="Ciri-ciri, habitat, dan informasi spesies" /></label>
          <label>Status IUCN<select name="iucnStatus" defaultValue="" required><option value="" disabled>Pilih status IUCN</option>{iucnStatuses.map(([code, label]) => <option key={code} value={code}>{code} — {label}</option>)}</select></label>
          <label>Foto {activeTab === "flora" ? "flora" : "fauna"} (boleh pilih beberapa)<input name="speciesImages" type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
          <small className="admin-help">Maksimal 6 foto, JPG/PNG/WebP, setiap foto maksimal 8 MB.</small>
          <button className="button button-dark" disabled={busy}>{busy ? "Menyimpan..." : `Tambah ${activeTab === "flora" ? "flora" : "fauna"}`}</button>
        </form>
      </section>
      <section className="admin-panel"><span className="eyebrow">DATA DARI ADMIN</span><h2>Daftar {activeTab === "flora" ? "flora" : "fauna"} <small>({visibleSpecies.length})</small></h2>
        {visibleSpecies.length ? <div className="admin-species-list">{visibleSpecies.map((item) => <article className="admin-species-item" key={item.id}>
          {item.images.length > 0 && <div className="admin-species-thumbs">{item.images.slice(0, 4).map((image, index) => <img src={image.src} alt={image.alt} key={`${image.src}-${index}`} />)}{item.images.length > 4 && <span>+{item.images.length - 4}</span>}</div>}
          <div className="admin-species-copy"><small>IUCN {item.iucnStatus}</small><h3>{item.name}</h3><p>{item.description}</p><small>{item.images.length} foto {item.images.length > 1 ? "· slideshow" : ""}</small></div>
          <button type="button" onClick={() => deleteSpecies(item.id)} disabled={busy} aria-label={`Hapus ${item.name}`}>Hapus</button>
        </article>)}</div> : <p className="admin-empty">Belum ada data {activeTab === "flora" ? "flora" : "fauna"}. Tambahkan melalui formulir ini.</p>}
      </section>
    </div>}
  </div></main>;
}
