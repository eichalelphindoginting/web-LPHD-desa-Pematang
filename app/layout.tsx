import type { Metadata } from "next";
import "./globals.css";

const description = "Situs resmi LPHD Desa Pematang, Kalianda, Lampung Selatan. Kenali pengelolaan hutan desa, ekowisata Cecakhah Way Pekhos, KUPS Damar Bujung, flora, dan fauna.";

export const metadata: Metadata = {
  title: "LPHD Desa Pematang | Hutan Lestari, Desa Mandiri",
  description,
  applicationName: "LPHD Desa Pematang",
  openGraph: {
    title: "LPHD Desa Pematang | Hutan Lestari, Desa Mandiri",
    description,
    locale: "id_ID",
    type: "website",
    siteName: "LPHD Desa Pematang",
  },
  twitter: { card: "summary_large_image", title: "LPHD Desa Pematang", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="id"><body>{children}</body></html>;
}
