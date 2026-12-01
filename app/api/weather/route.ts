import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.WEATHERAPI_KEY;
  if (!apiKey?.trim()) return NextResponse.json({ code: "MISSING_API_KEY", error: "Tambahkan WEATHERAPI_KEY di .env.local untuk mengaktifkan cuaca." }, { status: 503, headers: { "Cache-Control": "no-store" } });

  try {
    const query = new URLSearchParams({ key: apiKey, q: "-5.743033,105.610186", aqi: "no", lang: "id" });
    const response = await fetch(`https://api.weatherapi.com/v1/current.json?${query}`, { next: { revalidate: 900 } });
    const data = await response.json();
    if (!response.ok) {
      const providerCode = Number(data?.error?.code);
      const message = providerCode === 2006
        ? "Kunci WeatherAPI tidak valid. Periksa kembali WEATHERAPI_KEY."
        : providerCode === 2007
          ? "Kuota WeatherAPI bulan ini telah habis."
          : providerCode === 1006
            ? "Lokasi Desa Pematang belum ditemukan oleh WeatherAPI."
            : "WeatherAPI sedang tidak dapat memberikan data cuaca.";
      return NextResponse.json({ code: providerCode || "PROVIDER_ERROR", error: message }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
    if (!data?.current?.condition || typeof data.current.temp_c !== "number") {
      return NextResponse.json({ code: "INVALID_RESPONSE", error: "Respons cuaca belum lengkap. Silakan coba lagi." }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({
      temp: data.current.temp_c,
      humidity: data.current.humidity,
      precipitation: data.current.precip_mm,
      windSpeed: data.current.wind_kph,
      description: data.current.condition.text,
      icon: data.current.condition.icon,
      observedAt: data.current.last_updated,
    }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } });
  } catch {
    return NextResponse.json({ error: "Weather service could not be reached." }, { status: 502 });
  }
}
