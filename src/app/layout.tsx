import { idID } from "@clerk/localizations";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { Penyedia } from "@/components/penyedia";
import { adaClerk } from "@/lib/konfigurasi";
import "./globals.css";

const plex = IBM_Plex_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Cuapi", template: "%s | Cuapi" },
  description: "Hitung laba bersih toko dari Shopee, Tokopedia, dan TikTok Shop setelah HPP, biaya marketplace, dan iklan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const isi = <Penyedia>{children}</Penyedia>;
  return (
    <html lang="id" className={plex.variable} suppressHydrationWarning>
      <body>{adaClerk ? <ClerkProvider localization={idID} signInUrl="/masuk" signUpUrl="/daftar">{isi}</ClerkProvider> : isi}</body>
    </html>
  );
}
