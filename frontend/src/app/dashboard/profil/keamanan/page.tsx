import type { Metadata } from "next";
import { HalamanProfil } from "@/components/dashboard/halaman-profil";

export const metadata: Metadata = { title: "Keamanan" };

export default function Page() {
  return <HalamanProfil bagian="keamanan" />;
}
