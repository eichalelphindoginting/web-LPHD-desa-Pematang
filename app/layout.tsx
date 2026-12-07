import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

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
  return <html lang="id" className={inter.variable}><body>{children}</body></html>;
}
