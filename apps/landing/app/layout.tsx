import type { Metadata } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://tampah-landing.vercel.app"),
  title: "Tampah — POS Kedai Sayur | Harga pagi, kasir rapi",
  description:
    "Tampah adalah POS untuk kedai sayur: kasir offline-first satuan campuran kg/ons/ikat, harga harian dengan acuan pasar, stok FIFO, kasbon, dan rekap shift ke WhatsApp owner.",
  openGraph: {
    title: "Tampah — POS Kedai Sayur",
    description: "Harga pagi, kasir rapi. POS offline-first untuk kedai sayur.",
    type: "website",
    locale: "id_ID",
    images: [{ url: "https://tampah.vercel.app/icon-512-v2.png", width: 512, height: 512, alt: "Logo Tampah" }],
  },
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
