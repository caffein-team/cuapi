import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { Penyedia } from "@/components/penyedia";
import "./globals.css";

const plex = IBM_Plex_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Cuapi — Satu dashboard untuk Meta, Google, dan TikTok Ads", template: "%s | Cuapi" },
  description:
    "Cuapi menyatukan metrik Meta Ads, Google Ads, dan TikTok Ads dalam satu dashboard multi-tenant, lengkap dengan agen AI yang menganalisis, mengusulkan aksi, dan menunggu persetujuan Anda.",
};

export const viewport: Viewport = {
  themeColor: "#0b3b2e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={plex.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Penyedia>{children}</Penyedia>
      </body>
    </html>
  );
}
