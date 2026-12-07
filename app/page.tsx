"use client";

import { FormEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";

const wa = (number: string, text = "Halo, saya ingin bertanya.") => {
  const digits = number.replace(/\D/g, "");
  const internationalNumber = digits.startsWith("62") ? digits : `62${digits.replace(/^0/, "")}`;
  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(text)}`;
};

type PublishedPhoto = { id: string; src: string; alt: string };
type PublishedNews = { id: string; title: string; excerpt: string; body: string; publishedAt: string; coverPhotoId: string | null };
type PublishedSpecies = { id: string; category: "flora" | "fauna"; name: string; description: string; iucnStatus: string; images: { src: string; alt: string }[]; createdAt: string };
type PublishedProduct = { id: string; name: string; price: string; description: string; imageSrc: string | null; imageSrcs?: string[]; createdAt: string };

const iucnLabels: Record<string, string> = { EX: "Punah", EW: "Punah di Alam Liar", CR: "Kritis", EN: "Genting", VU: "Rentan", NT: "Hampir Terancam", LC: "Risiko Rendah", DD: "Data Kurang", NE: "Belum Dievaluasi" };
const heroSlides = [
  { src: "/images/hero/dscn4066.jpg", alt: "Dokumentasi alam dan lebah madu Desa Pematang" },
  { src: "/images/hero/dscn4109.jpg", alt: "Suasana hutan Desa Pematang" },
  { src: "/images/hero/dscn4168.jpg", alt: "Dokumentasi kawasan dan kegiatan Desa Pematang" },
];

function ManagedSpeciesCard({ item, onOpen }: { item: PublishedSpecies; onOpen: (item: PublishedSpecies) => void }) {
  return <article className="species-card managed-species-card image-only-species-card" key={item.id}>
    <button className="species-image-only-button" type="button" onClick={() => onOpen(item)} aria-label={"Buka foto " + item.name}>
      {item.images[0] ? <img src={item.images[0].src} alt={item.images[0].alt} loading="lazy" /> : <span>Foto belum tersedia</span>}
    </button>
  </article>;
}
function SpeciesCards({ entries, query, onOpen }: { entries: PublishedSpecies[]; query: string; onOpen: (item: PublishedSpecies) => void }) {
  const filtered = entries.filter((item) => `${item.name} ${item.description} ${item.iucnStatus}`.toLowerCase().includes(query.toLowerCase()));
  if (filtered.length === 0) return <div className="species-managed-empty"><span>🌿</span><h3>{query ? "Data tidak ditemukan" : "Belum ada data flora/fauna"}</h3><p>{query ? "Coba kata kunci lainnya." : "Data spesies yang ditambahkan melalui halaman admin akan tampil di sini."}</p>{!query && <a className="button button-dark" href="/admin">Kelola data spesies <span>↗</span></a>}</div>;
  return <div className="species-grid">{filtered.map((item) => <ManagedSpeciesCard item={item} key={item.id} onOpen={onOpen} />)}</div>;
}

function ProductCard({ product, index, onOrder }: { product: PublishedProduct; index: number; onOrder: (name: string) => string }) {
  const images = product.imageSrcs?.length ? product.imageSrcs : product.imageSrc ? [product.imageSrc] : [];
  const [activeImage, setActiveImage] = useState(0);
  return <article className="product-card" key={product.id}>
    <div className={`product-art product-${index % 5}`}>
      {images.length ? <img src={images[activeImage] ?? images[0]} alt={`${product.name} — foto ${activeImage + 1}`} loading="lazy" /> : <span>Produk KUPS</span>}
      {images.length > 1 && <div className="product-slide-controls"><button type="button" onClick={() => setActiveImage((current) => (current + images.length - 1) % images.length)} aria-label={`Foto sebelumnya ${product.name}`}>‹</button><span>{activeImage + 1} / {images.length}</span><button type="button" onClick={() => setActiveImage((current) => (current + 1) % images.length)} aria-label={`Foto berikutnya ${product.name}`}>›</button></div>}
    </div>
    <div className="product-info"><div><h4>{product.name}</h4><strong>{product.price}</strong>{product.description && <p>{product.description}</p>}</div><a href={onOrder(product.name)} aria-label={`Pesan ${product.name} melalui WhatsApp`}>↗</a></div>
  </article>;
}

function WeatherCard() {
  const [weather, setWeather] = useState<{ temp: number; description: string; icon: string; humidity: number; precipitation: number; windSpeed: number; observedAt: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [weatherError, setWeatherError] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  async function loadWeather() {
    setLoaded(true);
    try {
      const response = await fetch("/api/weather");
      const result = await response.json();
      if (!response.ok) {
        setWeatherError(result.error || "Data cuaca gagal dimuat.");
        setSetupRequired(result.code === "MISSING_API_KEY");
        return;
      }
      setWeather(result);
      setWeatherError("");
      setSetupRequired(false);
    } catch {
      setWeatherError("Layanan cuaca tidak dapat dijangkau. Coba lagi sebentar.");
      setSetupRequired(false);
    }
  }
  useEffect(() => { void loadWeather(); }, []);
  return <div className="weather-card">
    <div className="weather-icon">{weather?.icon ? <img src={`https:${weather.icon}`} alt="" /> : "☁️"}</div>
    <div><span className="eyebrow">CUACA SETEMPAT</span><h3>Kondisi Cuaca Air Terjun</h3>
      {weather ? <><p className="weather-result"><strong>{Math.round(weather.temp)}°C</strong> · {weather.description}</p><p className="weather-details">Kelembapan {weather.humidity}% · Angin {Math.round(weather.windSpeed)} km/j · Hujan {weather.precipitation} mm</p><small className="weather-source">Pembaruan {weather.observedAt.slice(11, 16)} WIB · <a href="https://www.weatherapi.com/" target="_blank" rel="noreferrer">WeatherAPI.com</a></small></> : <p>{loaded ? weatherError || "Cuaca belum tersedia." : "Memuat kondisi cuaca…"}</p>}
    </div>
    {!weather && setupRequired ? <a className="text-button" href="https://www.weatherapi.com/signup" target="_blank" rel="noreferrer">Buat API key gratis ↗</a> : !weather && <button className="text-button" onClick={loadWeather}>{loaded ? "Coba lagi ↗" : "Muat cuaca ↗"}</button>}
  </div>;
}

export default function Home() {
  const [heroSlide, setHeroSlide] = useState(0);
  const heroArtRef = useRef<HTMLDivElement>(null);
  const heroProgressRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const previousHeroSlideRef = useRef<number | null>(null);
  const [activeSpecies, setActiveSpecies] = useState<"flora" | "fauna">("flora");
  const [query, setQuery] = useState("");
  const [activeKups, setActiveKups] = useState<"khumbai" | "damar">("khumbai");
  const [waterfallSlide, setWaterfallSlide] = useState(0);
  const waterfallVideoRef = useRef<HTMLVideoElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [siteNews, setSiteNews] = useState<PublishedNews[]>([]);
  const [sitePhotos, setSitePhotos] = useState<PublishedPhoto[]>([]);
  const [siteSpecies, setSiteSpecies] = useState<PublishedSpecies[]>([]);
  const [siteProducts, setSiteProducts] = useState<PublishedProduct[]>([]);
  const [newsIndex, setNewsIndex] = useState(0);
  const [selectedNews, setSelectedNews] = useState<PublishedNews | null>(null);
  const [selectedSpecies, setSelectedSpecies] = useState<PublishedSpecies | null>(null);
  const [speciesDetailImage, setSpeciesDetailImage] = useState(0);
  const newsTrackRef = useRef<HTMLDivElement>(null);
  const newsCardRefs = useRef<(HTMLElement | null)[]>([]);
  const newsDialogRef = useRef<HTMLDivElement>(null);
  const newsDragRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number; moved: boolean } | null>(null);
  const suppressNewsClickRef = useRef(false);
  const newsScrollTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => setHeroSlide((index) => (index + 1) % heroSlides.length), 7000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const image = heroArtRef.current?.querySelector<HTMLImageElement>(`[data-hero-slide="${heroSlide}"]`);
    const previousIndex = previousHeroSlideRef.current;
    const previousImage = previousIndex === null ? null : heroArtRef.current?.querySelector<HTMLImageElement>(`[data-hero-slide="${previousIndex}"]`);
    const progress = heroProgressRefs.current[heroSlide];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heroArtRef.current?.querySelectorAll<HTMLImageElement>("[data-hero-slide]").forEach((slide, index) => { gsap.set(slide, { autoAlpha: index === heroSlide ? 1 : 0, clearProps: "transform" }); });
      heroProgressRefs.current.forEach((bar, index) => { if (bar) gsap.set(bar, { scaleY: index === heroSlide ? 1 : 0 }); });
      previousHeroSlideRef.current = heroSlide;
      return;
    }
    heroProgressRefs.current.forEach((bar) => { if (bar) gsap.set(bar, { scaleY: 0 }); });
    const timeline = gsap.timeline();
    if (previousImage && previousImage !== image) gsap.set(previousImage, { autoAlpha: 1 });
    if (image) timeline.fromTo(image, { autoAlpha: previousIndex === null ? 1 : 0, scale: previousIndex === null ? 1 : 1.06 }, { autoAlpha: 1, scale: 1, duration: 1.15, ease: "power2.out" }, 0);
    if (previousImage && previousImage !== image) timeline.to(previousImage, { autoAlpha: 0, duration: 1.05, ease: "power2.out" }, 0);
    if (progress) timeline.fromTo(progress, { scaleY: 0 }, { scaleY: 1, duration: 7, ease: "none" }, 0);
    previousHeroSlideRef.current = heroSlide;
    return () => { timeline.kill(); };
  }, [heroSlide]);

  const scrollNews = (direction: -1 | 1) => {
    if (!siteNews.length) return;
    const nextIndex = newsIndex + direction;
    const track = newsTrackRef.current;
    const card = newsCardRefs.current[nextIndex];
    if (track && card) {
      const trackBounds = track.getBoundingClientRect();
      const cardBounds = card.getBoundingClientRect();
      track.scrollTo({ left: track.scrollLeft + cardBounds.left + cardBounds.width / 2 - (trackBounds.left + trackBounds.width / 2), behavior: "smooth" });
    }
  };

  const beginNewsDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const track = event.currentTarget;
    if (newsScrollTimeoutRef.current !== null) window.clearTimeout(newsScrollTimeoutRef.current);
    newsScrollTimeoutRef.current = null;
    newsDragRef.current = { pointerId: event.pointerId, startX: event.clientX, startScrollLeft: track.scrollLeft, moved: false };
    suppressNewsClickRef.current = false;
    track.classList.add("is-dragging");
    track.setPointerCapture(event.pointerId);
  };

  const moveNewsDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = newsDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = event.clientX - drag.startX;
    if (Math.abs(distance) > 5) drag.moved = true;
    if (drag.moved) {
      event.preventDefault();
      event.currentTarget.scrollLeft = drag.startScrollLeft - distance;
    }
  };

  const endNewsDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = newsDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressNewsClickRef.current = drag.moved;
    newsDragRef.current = null;
    event.currentTarget.classList.remove("is-dragging");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const handleNewsScroll = () => {
    if (newsDragRef.current) return;
    if (newsScrollTimeoutRef.current !== null) window.clearTimeout(newsScrollTimeoutRef.current);
    newsScrollTimeoutRef.current = window.setTimeout(() => {
      newsScrollTimeoutRef.current = null;
      updateNewsIndex();
    }, 140);
  };

  const suppressDraggedNewsClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressNewsClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressNewsClickRef.current = false;
  };

  const updateNewsIndex = () => {
    if (newsDragRef.current) return;
    const track = newsTrackRef.current;
    if (!track || !newsCardRefs.current.length) return;
    const center = track.getBoundingClientRect().left + track.clientWidth / 2;
    const nearest = newsCardRefs.current.reduce((best, card, index) => {
      if (!card) return best;
      const bounds = card.getBoundingClientRect();
      const distance = Math.abs(bounds.left + bounds.width / 2 - center);
      return distance < best.distance ? { index, distance } : best;
    }, { index: 0, distance: Number.POSITIVE_INFINITY });
    let centeredIndex = nearest.index;
    if (siteNews.length && centeredIndex < siteNews.length) centeredIndex += siteNews.length;
    else if (siteNews.length && centeredIndex >= siteNews.length * 2) centeredIndex -= siteNews.length;
    if (centeredIndex !== nearest.index) {
      const originalCard = newsCardRefs.current[nearest.index];
      const matchingCard = newsCardRefs.current[centeredIndex];
      if (originalCard && matchingCard) track.scrollLeft += matchingCard.getBoundingClientRect().left - originalCard.getBoundingClientRect().left;
    }
    setNewsIndex(centeredIndex);
  };

  useLayoutEffect(() => {
    if (!siteNews.length) return;
    const track = newsTrackRef.current;
    const activeCard = newsCardRefs.current[newsIndex];
    if (!track || !activeCard) return;
    if (track.dataset.centered !== String(siteNews.length)) {
      const trackBounds = track.getBoundingClientRect();
      const cardBounds = activeCard.getBoundingClientRect();
      track.scrollLeft += cardBounds.left + cardBounds.width / 2 - (trackBounds.left + trackBounds.width / 2);
      track.dataset.centered = String(siteNews.length);
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    newsCardRefs.current.slice(0, siteNews.length * 3).forEach((card, index) => {
      if (!card || index === newsIndex) return;
      const distance = index - newsIndex;
      const side = distance < 0 ? -1 : 1;
      const steps = Math.abs(distance);
      const visibleSteps = Math.min(steps, 3);
      gsap.set(card, { transformPerspective: 1400 });
      gsap.to(card, { rotationY: side < 0 ? 34 : -34, rotationZ: side * Math.min(visibleSteps * 1.3, 4), z: -70 - visibleSteps * 45, x: side * visibleSteps * 16, y: visibleSteps * 7, scale: Math.max(0.76, 1 - visibleSteps * 0.09), autoAlpha: visibleSteps <= 2 ? 0.82 : 0, duration: 0.72, ease: "power3.out", overwrite: true });
    });
    gsap.to(activeCard, { rotationY: 0, rotationZ: 0, z: 0, x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.62, ease: "power3.out", overwrite: true });
  }, [newsIndex, siteNews.length]);

  useEffect(() => () => {
    if (newsScrollTimeoutRef.current !== null) window.clearTimeout(newsScrollTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (!selectedNews && !selectedSpecies) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setSelectedNews(null); setSelectedSpecies(null); } };
    window.addEventListener("keydown", closeOnEscape);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && newsDialogRef.current) {
      gsap.fromTo(newsDialogRef.current, { autoAlpha: 0, y: 24, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.38, ease: "power3.out" });
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedNews, selectedSpecies]);

  useEffect(() => {
    fetch("/api/content", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((content) => {
        if (!content) return;
        setSiteNews(content.news ?? []);
        setNewsIndex((content.news ?? []).length);
        setSitePhotos(content.photos ?? []);
        setSiteSpecies(content.species ?? []);
        setSiteProducts(content.products ?? []);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const introContext = gsap.context(() => {
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .from(".hero-copy-panel", { autoAlpha: 0, y: 16, duration: 0.65 }, 0)
        .from(".hero-content .eyebrow", { autoAlpha: 0, y: 14, duration: 0.55 }, 0.1)
        .from(".hero-title-line > span", { autoAlpha: 0, yPercent: 110, rotationX: -12, transformOrigin: "center bottom", duration: 0.9, stagger: 0.16 }, 0.18)
        .from(".slogan-rule", { scaleX: 0, transformOrigin: "left center", duration: 0.65 }, 0.82)
        .from(".hero-copy-panel > p", { autoAlpha: 0, y: 14, duration: 0.55 }, 0.55)
        .from(".hero-actions .button", { autoAlpha: 0, y: 14, duration: 0.5, stagger: 0.1 }, 0.68)
        .from(".hero-bottom", { autoAlpha: 0, y: 10, duration: 0.5 }, 0.7);
    });

    const revealTargets = document.querySelectorAll<HTMLElement>(
      ".section-heading, .stat, .about-copy, .vision-grid article, .cwp-feature, .amenity, .damar-story, .product-card, .species-card, .ecosystem-note, .contact-card, .message-form, .organization, .visit-grid, .infographic-section"
    );
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target as HTMLElement;
        gsap.fromTo(element, { autoAlpha: 0, y: 18 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: "power2.out",
          clearProps: "all",
        });
        observer.unobserve(element);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

    revealTargets.forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      introContext.revert();
    };
  }, []);

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const recipient = data.get("kups");
    const target = recipient === "damar" ? "082181711009" : recipient === "ketua" ? "+62 853-6943-9936" : "08311818311";
    const message = `Halo, saya ${data.get("nama")}. ${data.get("pesan")}`;
    window.open(wa(target, message), "_blank", "noopener,noreferrer");
  };

  return <>
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#beranda" aria-label="LPHD Desa Pematang, beranda"><span className="brand-mark"><Image src="/lphd-logo-clean.webp" alt="" width={42} height={37} priority /></span><span><strong>LPHD</strong><small>DESA PEMATANG</small></span></a>
        <button className="menu-toggle" aria-label="Buka menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "✕" : "☰"}</button>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Navigasi utama">
          {[ ["Beranda", "#beranda"], ["Berita", "#berita"], ["Tentang Kami", "#tentang"], ["KUPS", "#kups"], ["Flora & Fauna", "#biodiversitas"], ["Kontak", "#kontak"] ].map(([label, href]) => <a key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <a className="nav-contact" href="#kontak">Hubungi kami <span>↗</span></a>
        </nav>
      </div>
    </header>

    <main>
      <section className="hero" id="beranda">
        <div className="hero-art" ref={heroArtRef} aria-hidden="true">{heroSlides.map((slide, index) => <Image key={slide.src} className="hero-background" data-hero-slide={index} src={slide.src} alt="" fill priority={index === 0} sizes="100vw" style={{ opacity: index === heroSlide ? 1 : 0, zIndex: index === heroSlide ? 2 : 1 }} />)}</div>
        <div className="hero-shade" aria-hidden="true"></div>
        <div className="hero-slide-indicators" role="group" aria-label="Pilih foto latar beranda">{heroSlides.map((slide, index) => <button key={slide.src} type="button" className={heroSlide === index ? "active" : ""} aria-label={`Tampilkan foto ${index + 1}: ${slide.alt}`} aria-pressed={heroSlide === index} onClick={() => setHeroSlide(index)}><span className="hero-slide-track"><span ref={(element) => { heroProgressRefs.current[index] = element; }} className="hero-slide-progress" /></span></button>)}<small>{String(heroSlide + 1).padStart(2, "0")} / {String(heroSlides.length).padStart(2, "0")}</small></div>
        <div className="hero-content page-wrap"><div className="hero-copy-panel">
          <span className="eyebrow eyebrow-light"><i></i> SEMANGAT LPHD DESA PEMATANG</span>
          <h1 className="hero-title"><span className="hero-title-line"><span>Hutan lestari</span></span><span className="hero-title-line hero-title-accent"><span> Masyarakat sejahtera</span></span><span className="slogan-rule" aria-hidden="true" /></h1>
          <p>Selamat datang di situs resmi LPHD Desa Pematang, Kec. Kalianda, Kab. Lampung Selatan, Lampung.</p>
          <div className="hero-actions"><a className="button button-honey" href="#tentang">Kenali LPHD <span>↓</span></a><a className="button button-glass" href="#kups">Jelajahi potensi <span>↗</span></a></div>
        </div></div>
        <div className="hero-bottom"><span>{String(heroSlide + 1).padStart(2, "0")} / {String(heroSlides.length).padStart(2, "0")} — DESA PEMATANG</span><span>LAMPUNG SELATAN, LAMPUNG</span></div>
      </section>

      <section className="stat-strip"><div className="page-wrap stats">
        <div className="stat"><span className="stat-icon">⌁</span><div><strong>±141 <small>ha</small></strong><span>Luas kawasan kelola</span></div></div>
        <div className="stat"><span className="stat-icon">♧</span><div><strong>±25 <small>orang</small></strong><span>Dikelola bersama masyarakat</span></div></div>
        <div className="stat"><span className="stat-icon">◷</span><div><strong>2017</strong><span>Berdiri sejak</span></div></div>
        <div className="stat-caption">Bersama masyarakat,<br />untuk hutan yang lestari.</div>
      </div></section>

      <section className="news-section" id="berita"><div className="page-wrap section">
        <div className="section-heading"><div><span className="eyebrow">KABAR DARI DESA</span><h2>Berita dan<br /><em>cerita Pematang.</em></h2></div><span className="heading-number">02 <i>/ 06</i></span></div>
        {siteNews.length ? <><div className="news-carousel-controls"><span>{String(((newsIndex % siteNews.length) + siteNews.length) % siteNews.length + 1).padStart(2, "0")} / {String(siteNews.length).padStart(2, "0")} · Geser atau seret untuk melihat berita lainnya</span><div><button type="button" onClick={() => scrollNews(-1)} aria-label="Berita sebelumnya">←</button><button type="button" onClick={() => scrollNews(1)} aria-label="Berita berikutnya">→</button></div></div><div className="public-news-grid" ref={newsTrackRef} onScroll={handleNewsScroll} onPointerDown={beginNewsDrag} onPointerMove={moveNewsDrag} onPointerUp={endNewsDrag} onPointerCancel={endNewsDrag} onClickCapture={suppressDraggedNewsClick}>{[0, 1, 2].flatMap((cycle) => siteNews.map((item, itemIndex) => {
          const cover = sitePhotos.find((photo) => photo.id === item.coverPhotoId);
          const index = cycle * siteNews.length + itemIndex;
          return <article className="public-news-card" key={`${cycle}-${item.id}`} ref={(node) => { newsCardRefs.current[index] = node; }}>
            <button className="public-news-cover" type="button" onClick={() => setSelectedNews(item)} aria-label={`Buka berita: ${item.title}`}>{cover ? <img src={cover.src} alt={cover.alt} loading="lazy" /> : <span>🌿</span>}</button>
            <div className="public-news-copy"><small>{new Date(item.publishedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</small><h3><button type="button" onClick={() => setSelectedNews(item)}>{item.title}</button></h3><p>{item.excerpt}</p><button className="public-news-read" type="button" onClick={() => setSelectedNews(item)}>Baca berita lengkap <span>↗</span></button></div>
          </article>;
        }))}</div></> : <div className="news-empty"><span>✳</span><p>Belum ada berita yang diterbitkan. Kabar kegiatan LPHD akan tampil di sini.</p></div>}
      </div></section>
      <section className="section about-section page-wrap" id="tentang">
        <div className="section-heading"><div><span className="eyebrow">TENTANG KAMI</span><h2>Hutan terjaga,<br /><em>masyarakat berdaya.</em></h2></div><span className="heading-number">03 <i>/ 06</i></span></div>
        <div className="about-layout"><div className="about-aside"><div className="about-seal"><Image src="/lphd-logo-clean.webp" alt="Logo LPHD Desa Pematang" width={112} height={98} /></div><span>LEMBAGA PENGELOLA<br />HUTAN DESA</span><a href="#kontak">Kenali lebih dekat <b>↗</b></a></div>
          <div className="about-copy"><p className="lead-copy">Lembaga Pengelola Hutan Desa (LPHD) Desa Pematang merupakan lembaga kemitraan perhutanan sosial yang berlokasi di Desa Pematang, Kecamatan Kalianda, Kabupaten Lampung Selatan, Provinsi Lampung.</p>
            <p>Berdasarkan legalitas formal yang tertuang dalam Surat Keputusan (SK) Nomor: SK.1647/Menlhk_PSKL/PKPS/PSL.0/3/2017, lembaga ini memegang fungsi utama untuk melindungi, mengawasi, serta memanfaatkan kawasan hutan sekitar secara lestari melalui keterlibatan aktif masyarakat setempat. Dalam menjalankan operasionalnya, LPHD Desa Pematang berada di bawah wilayah kerja sama dan pendampingan intensif dari Kesatuan Pengelolaan Hutan (KPH) Way Pisang.</p>
            <p>Untuk mendukung kesejahteraan ekonomi warga sekaligus menjaga ekosistem hutan, LPHD Desa Pematang mengembangkan berbagai fokus kegiatan melalui Kelompok Usaha Perhutanan Sosial (KUPS). KUPS Damar Bujung bergerak di bidang budidaya lebah madu. LPHD juga mengembangkan ekowisata dan konservasi berbasis eduwisata melalui destinasi air terjun Cecakhah di kawasan hutan desa, yang dikelola KUPS Khumbai.</p>
            <div className="organization"><div><span className="eyebrow">ORANG-ORANG DI BALIK PENGELOLAAN</span><h3>Struktur organisasi</h3><p>Pengurus LPHD Desa Pematang bekerja bersama untuk menjaga kawasan hutan dan mengembangkan usaha masyarakat.</p></div><a className="organization-image-link" href="/images/struktur-lphd.png" target="_blank" rel="noreferrer"><Image className="organization-image" src="/images/struktur-lphd.png" alt="Bagan struktur organisasi LPHD Desa Pematang" width={1400} height={1000} sizes="(max-width: 760px) 100vw, 70vw" /></a></div>
          </div>
        </div>
      </section>

      <section className="kups-section" id="kups"><div className="page-wrap section">
        <div className="section-heading"><div><span className="eyebrow">KUPS</span><h2>Kelompok Usaha<br /><em>Perhutanan Sosial</em></h2></div><span className="heading-number">04 <i>/ 06</i></span></div>
        <div className="tab-row" role="tablist" aria-label="Pilih kelompok usaha"><button role="tab" aria-selected={activeKups === "khumbai"} className={activeKups === "khumbai" ? "tab active" : "tab"} onClick={() => setActiveKups("khumbai")}><span>01</span> KUPS Khumbai</button><button role="tab" aria-selected={activeKups === "damar"} className={activeKups === "damar" ? "tab active" : "tab"} onClick={() => setActiveKups("damar")}><span>02</span> KUPS Damar Bujung</button></div>

        {activeKups === "khumbai" ? <div className="kups-content" role="tabpanel">
          <div className="kups-intro"><div><span className="eyebrow">EKOWISATA · KALIANDA</span><h3>Air Terjun<br /><em>Cecakhah Way Pekhos</em></h3></div><p>Air terjun Cecakhah Way Pekhos berada di Desa Pematang, Kecamatan Kalianda, Kabupaten Lampung Selatan. Perjalanan dari Kota Bandar Lampung memakan waktu kurang lebih 2 jam.</p></div>
          <div className="cwp-feature"><div className="cwp-art cwp-photo-art cwp-slide-frame">
            {waterfallSlide === 0 ? <Image className="waterfall-slide-media" src="/media/air-terjun/IMG-20261127-WA0201.jpg" alt="Air Terjun Cecakhah Way Pekhos di Desa Pematang" width={1200} height={900} sizes="(max-width: 760px) 100vw, 55vw" /> : waterfallSlide === 1 ? <Image className="waterfall-slide-media" src="/media/air-terjun/IMG-20261127-WA0202.jpg" alt="Pemandangan lain Air Terjun Cecakhah" width={1200} height={900} sizes="(max-width: 760px) 100vw, 55vw" /> : <video ref={waterfallVideoRef} className="waterfall-slide-media waterfall-slide-video" controls playsInline preload="metadata" poster="/media/air-terjun/IMG-20261127-WA0201.jpg" aria-label="Video alam Air Terjun Cecakhah dan tempat budidaya madu"><source src="/media/video/video-air-terjun.mp4" type="video/mp4" />Browser tidak mendukung pemutaran video.</video>}
            <span>{waterfallSlide === 2 ? <>SUASANA ALAM<br />PEMATANG</> : <>CECAKHAH<br />WAY PEKHOS</>}</span><small>{waterfallSlide === 2 ? "Air terjun · hutan · madu" : "Desa Pematang · Kalianda"}</small>
            <div className="waterfall-slide-controls">{waterfallSlide === 2 && <button type="button" className="waterfall-fullscreen-button" onClick={() => { const video = waterfallVideoRef.current; if (video?.requestFullscreen) void video.requestFullscreen(); }} aria-label="Tampilkan video layar penuh" title="Layar penuh">⛶</button>}<button type="button" onClick={() => setWaterfallSlide((slide) => (slide + 2) % 3)} aria-label="Slide sebelumnya">‹</button><span>{waterfallSlide + 1} / 3</span><button type="button" onClick={() => setWaterfallSlide((slide) => (slide + 1) % 3)} aria-label="Slide berikutnya">›</button></div>
            <div className="waterfall-slide-dots" aria-label="Pilih slide air terjun">{[0, 1, 2].map((slide) => <button key={slide} type="button" className={waterfallSlide === slide ? "active" : ""} onClick={() => setWaterfallSlide(slide)} aria-label={`Buka slide ${slide + 1}`} />)}</div>
          </div><div className="cwp-story"><span className="eyebrow">CERITA DI BALIK NAMA</span><p>Dalam bahasa Lampung, <em>cecakhah</em> artinya air terjun yang bertingkat. Sementara <em>way pekhos</em> berarti air asam, merujuk pada perpaduan air belerang dan air tawar.</p><div className="contact-links"><a href={wa("08311818311", "Halo, saya ingin bertanya tentang wisata Cecakhah Way Pekhos.")} className="button button-dark">WhatsApp 0831 1818 311 <span>↗</span></a><a href="https://instagram.com/cwp_pematang" target="_blank" rel="noreferrer">Instagram @cwp_pematang ↗</a><a href="https://www.tiktok.com/@cecakhahwaypekhos" target="_blank" rel="noreferrer">TikTok Cecakhah Way Pekhos ↗</a></div></div></div>
          <div className="amenities"><div><span className="eyebrow">YANG TERSEDIA</span><h3>Jelajahi dengan nyaman.</h3></div><div className="amenity-grid">{[["P", "Parkiran"], ["⌖", "Peta lokasi"], ["↗", "Tracking"], ["⌂", "Gazebo"], ["△", "Area camp"], ["♻", "Tong sampah"], ["➜", "Petunjuk arah"]].map(([icon, label]) => <div className="amenity" key={label}><span>{icon}</span>{label}</div>)}</div></div>
          <div className="visit-grid"><div className="map-frame"><iframe title="Peta lokasi Air Terjun Cecakhah Way Pekhos" loading="lazy" src="https://maps.google.com/maps?q=-5.7367115%2C105.61643&t=&z=16&ie=UTF8&iwloc=&output=embed" /><a href="https://maps.app.goo.gl/7YzrVRaiRURAAxKa9" target="_blank" rel="noreferrer">Buka peta ↗</a></div><WeatherCard /></div>
          <div className="infographic-section"><div><span className="eyebrow">PANDUAN JALUR WISATA</span><h3>Peta infografis<br /><em>Air Terjun Way Pekhos.</em></h3><p>Kenali jalur dan titik-titik wisata sebelum menjelajah kawasan.</p></div><a className="infographic-image-link" href="/images/peta-infografis-cecakhah.png" target="_blank" rel="noreferrer" aria-label="Buka peta infografis wisata dalam ukuran penuh"><Image className="infographic-image" src="/images/peta-infografis-cecakhah.png" alt="Peta infografis jalur wisata Air Terjun Way Pekhos" width={6300} height={9449} sizes="(max-width: 760px) 100vw, 850px" /></a></div>
        </div> : <div className="kups-content" role="tabpanel">
          <div className="kups-intro"><div><span className="eyebrow">BUDIDAYA LEBAH TRIGONA · SEJAK 2023</span><h3>KUPS Damar<br /><em>Bujung</em></h3></div><p>KUPS Damar Bujung membudidayakan lebah Trigona di lahan pribadi di bawah naungan LPHD Pematang. Lokasi dipilih untuk menjaga keamanan dan menyediakan sumber nektar yang lebih memadai.</p></div>
          <div className="damar-story damar-story-with-photo">
            <div className="damar-story-panel" style={{ position: "relative" }}><Image className="damar-story-background" src="/media/kups/damar-bujung.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 50vw" /><div className="damar-story-overlay" /><div className="damar-story-copy"><span className="eyebrow">TUMBUH BERSAMA ALAM</span><h3>Satu lahan,<br />banyak kehidupan.</h3><p>KUPS Damar Bujung dibentuk pada 2023, berawal dari ketertarikan pada budidaya lebah Trigona. Sistem agrosilvopastura memadukan tanaman berkayu, pertanian, dan peternakan.</p><div className="contact-links"><a href={wa("082181711009", "Halo, saya ingin bertanya tentang produk KUPS Damar Bujung.")} className="button button-dark">WhatsApp 0821 8171 1009 <span>↗</span></a><a href="https://instagram.com/kupsmadu.2026" target="_blank" rel="noreferrer">Instagram @kupsmadu.2026 ↗</a></div></div></div>
            <div className="agro-graphic"><div className="agro-center">KEHIDUPAN<br />SELARAS</div><div className="agro-node node-tree"><span>🌳</span><b>Tanaman berkayu</b></div><div className="agro-node node-crop"><span>🌱</span><b>Vanili · pisang · kelapa</b></div><div className="agro-node node-bee"><span>🐝</span><b>Lebah Trigona</b></div><div className="agro-node node-goat"><span>🐐</span><b>Peternakan kambing</b></div><div className="agro-note">AGROSILVOPASTURA</div></div>
          </div>          <div className="product-heading"><span className="eyebrow">HASIL KUPS DAMAR BUJUNG</span><h3>Rasa dan karya dari desa.</h3><p>Produk dapat dipesan langsung melalui WhatsApp.</p></div>
          {siteProducts.length ? <div className="product-grid">{siteProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} onOrder={(name) => wa("082181711009", `Halo, saya ingin memesan ${name}.`)} />)}</div> : <div className="products-empty"><p>Produk KUPS akan tampil di sini setelah ditambahkan melalui admin.</p><a href="/admin">Kelola produk KUPS ↗</a></div>}
        </div>}
      </div></section>

      

      

      <section className="section biodiversity-section page-wrap" id="biodiversitas">
        <div className="section-heading"><div><span className="eyebrow">KEHIDUPAN DI SEKITAR AIR TERJUN</span><h2>Kenali penghuni<br /><em>sekitar air terjun.</em></h2></div><span className="heading-number">05 <i>/ 06</i></span></div>
        <div className="biodiversity-tools"><div className="species-tabs" role="tablist" aria-label="Pilih flora atau fauna"><button className={activeSpecies === "flora" ? "species-tab active" : "species-tab"} onClick={() => { setActiveSpecies("flora"); setQuery(""); }} role="tab" aria-selected={activeSpecies === "flora"}>Flora <span>{siteSpecies.filter((item) => item.category === "flora").length}</span></button><button className={activeSpecies === "fauna" ? "species-tab active" : "species-tab"} onClick={() => { setActiveSpecies("fauna"); setQuery(""); }} role="tab" aria-selected={activeSpecies === "fauna"}>Fauna <span>{siteSpecies.filter((item) => item.category === "fauna").length}</span></button></div><label className="search-box"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama atau deskripsi..." aria-label="Cari flora atau fauna" /></label></div>
        <SpeciesCards entries={siteSpecies.filter((item) => item.category === activeSpecies)} query={query} onOpen={(item) => { setSelectedSpecies(item); setSpeciesDetailImage(0); }} />
        <div className="ecosystem-note"><span className="ecosystem-icon">✳</span><div><span className="eyebrow">SEMUA SALING TERHUBUNG</span><p>Flora dan fauna saling mendukung dalam menjaga keseimbangan ekosistem hutan. Pohon menyediakan habitat, sumber pakan, dan pelindung lingkungan. Siamang, lutung, tupai, serta burung membantu penyebaran biji; katak mengontrol populasi serangga; dan kaki seribu menguraikan bahan organik. Sinergi ini membantu menjaga kelestarian hutan, ketersediaan air, serta stabilitas lingkungan.</p></div></div>
      </section>

      <section className="page-wrap microstock-wrap" aria-labelledby="microstock-title"><div className="microstock"><div><span className="eyebrow">DOKUMENTASI KEANEKARAGAMAN HAYATI</span><h3 id="microstock-title">Bagikan cerita alam<br />kepada dunia.</h3></div><p>Foto flora dan fauna dapat didokumentasikan melalui platform mikrostock global seperti Shutterstock. Dengan kata kunci yang terstruktur, dokumentasi berlisensi dapat mendukung materi edukasi, penelitian, dan kampanye konservasi lingkungan.</p><a className="button button-dark" href="https://www.shutterstock.com/id/" target="_blank" rel="noreferrer">Jelajahi Shutterstock <span>↗</span></a></div></section>

      <section className="contact-section" id="kontak"><div className="page-wrap section"><div className="section-heading"><div><span className="eyebrow eyebrow-light">MARI TERHUBUNG</span><h2>Sapa kami,<br /><em>kunjungi Pematang.</em></h2></div><span className="heading-number">07 <i>/ 07</i></span></div>
        <div className="contact-layout"><div className="contact-details"><p>Ingin berkunjung, mengenal produk, atau bertanya tentang pengelolaan hutan desa? Hubungi kelompok kami.</p><a className="contact-card" href={wa("+62 853-6943-9936", "Halo, saya ingin menghubungi Ketua LPHD Desa Pematang.")}><span className="contact-symbol">↗</span><span><small>KETUA LPHD DESA PEMATANG</small><b>+62 853-6943-9936</b><i>WhatsApp · Ketua LPHD</i></span></a><a className="contact-card" href={wa("08311818311")}><span className="contact-symbol">↗</span><span><small>KUPS KHUMBAI · EKOWISATA</small><b>0831 1818 311</b><i>WhatsApp · @cwp_pematang</i></span></a><a className="contact-card" href={wa("082181711009")}><span className="contact-symbol">↗</span><span><small>KUPS DAMAR BUJUNG · MADU</small><b>0821 8171 1009</b><i>WhatsApp · @kupsmadu.2026</i></span></a><div className="address"><span>⌖</span><p>Desa Pematang, Kecamatan Kalianda,<br />Kabupaten Lampung Selatan, Lampung</p></div></div>
          <form className="message-form" onSubmit={sendMessage}><span className="eyebrow">KIRIM PESAN</span><h3>Ada yang ingin ditanyakan?</h3><label>Nama<input name="nama" required placeholder="Nama Anda" /></label><label>Ditujukan kepada<select name="kups"><option value="ketua">Ketua LPHD</option><option value="khumbai">KUPS Khumbai</option><option value="damar">KUPS Damar Bujung</option></select></label><label>Pesan<textarea name="pesan" required rows={3} placeholder="Tulis pesan Anda..." /></label><button className="button button-honey" type="submit">Kirim via WhatsApp <span>↗</span></button><small>Pesan akan dibuka di WhatsApp untuk dikirim.</small></form>
        </div><div className="contact-map"><iframe title="Peta lokasi Air Terjun Cecakhah Way Pekhos" loading="lazy" src="https://maps.google.com/maps?q=-5.7367115%2C105.61643&t=&z=16&ie=UTF8&iwloc=&output=embed" /><a href="https://maps.app.goo.gl/7YzrVRaiRURAAxKa9" target="_blank" rel="noreferrer">Lihat lokasi di Google Maps ↗</a></div>
      </div></section>
    </main>
    {selectedSpecies && <div className="news-dialog-backdrop" role="presentation" onClick={() => setSelectedSpecies(null)}><div className="news-dialog species-dialog" role="dialog" aria-modal="true" aria-label={"Foto " + selectedSpecies.name} ref={newsDialogRef} onClick={(event) => event.stopPropagation()}>
      <button className="news-dialog-close" type="button" onClick={() => setSelectedSpecies(null)} aria-label="Tutup detail spesies">Tutup ×</button>
      {selectedSpecies.images.length > 0 && <div className="species-dialog-image-wrap"><img src={selectedSpecies.images[speciesDetailImage]?.src ?? selectedSpecies.images[0].src} alt={selectedSpecies.images[speciesDetailImage]?.alt ?? selectedSpecies.name} />{selectedSpecies.images.length > 1 && <div className="species-dialog-controls"><button type="button" onClick={() => setSpeciesDetailImage((index) => (index + selectedSpecies.images.length - 1) % selectedSpecies.images.length)} aria-label="Foto sebelumnya">‹</button><span>{speciesDetailImage + 1} / {selectedSpecies.images.length}</span><button type="button" onClick={() => setSpeciesDetailImage((index) => (index + 1) % selectedSpecies.images.length)} aria-label="Foto berikutnya">›</button></div>}</div>}
    </div></div>}
    {selectedNews && <div className="news-dialog-backdrop" role="presentation" onClick={() => setSelectedNews(null)}><div className="news-dialog" role="dialog" aria-modal="true" aria-labelledby="news-dialog-title" ref={newsDialogRef} onClick={(event) => event.stopPropagation()}>
      <button className="news-dialog-close" type="button" onClick={() => setSelectedNews(null)} aria-label="Tutup berita">Tutup ×</button>
      {(() => {
        const cover = sitePhotos.find((photo) => photo.id === selectedNews.coverPhotoId);
        return <>{cover && <div className="news-dialog-image-wrap"><img className="news-dialog-image" src={cover.src} alt={cover.alt} /></div>}<div className="news-dialog-content"><small>{new Date(selectedNews.publishedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</small><h2 id="news-dialog-title">{selectedNews.title}</h2><p className="news-dialog-excerpt">{selectedNews.excerpt}</p><div className="news-dialog-body">{selectedNews.body}</div></div></>;
      })()}
    </div></div>}

    <footer className="site-footer"><div className="page-wrap footer-main"><a className="brand brand-footer" href="#beranda"><span className="brand-mark"><Image src="/lphd-logo-clean.webp" alt="" width={42} height={37} /></span><span><strong>LPHD</strong><small>DESA PEMATANG</small></span></a><p>Lembaga Pengelola Hutan Desa<br />Desa Pematang, Kalianda, Lampung Selatan</p><div className="footer-links"><a href="#tentang">Tentang</a><a href="#kups">KUPS</a><a href="#berita">Berita</a><a href="#biodiversitas">Flora & Fauna</a><a href="#kontak">Kontak</a><a href="/admin">Admin</a></div><div className="footer-social"><a href="https://instagram.com/cwp_pematang" target="_blank" rel="noreferrer" aria-label="Instagram CWP">IG ↗</a><a href="https://www.tiktok.com/@cecakhahwaypekhos" target="_blank" rel="noreferrer" aria-label="TikTok CWP">TT ↗</a></div></div><div className="page-wrap footer-bottom"><span>Di bawah pendampingan KPH Way Pisang</span><span>SK.1647/Menlhk_PSKL/PKPS/PSL.0/3/2017</span><span>© LPHD Desa Pematang</span></div><p className="weather-attribution">Weather data by <a href="https://www.weatherapi.com/" target="_blank" rel="noreferrer">WeatherAPI.com</a></p></footer>
    <div className="floating-whatsapp"><span>Hubungi kami</span><a href={wa("08311818311")} aria-label="WhatsApp KUPS Khumbai">☏</a><a href={wa("082181711009")} aria-label="WhatsApp KUPS Damar Bujung">🐝</a><a href={wa("+62 853-6943-9936", "Halo, saya ingin menghubungi Ketua LPHD Desa Pematang.")} aria-label="WhatsApp Ketua LPHD">♙</a></div>
  </>;
}
