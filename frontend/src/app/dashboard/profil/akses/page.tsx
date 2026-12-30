import type { Metadata } from "next";
import { HalamanProfil } from "@/components/dashboard/halaman-profil";

export const metadata: Metadata = { title: "Hak akses" };

export default function Page() {
  return <HalamanProfil bagian="akses" />;
}
