import type { Metadata } from "next";
import { HalamanProfil } from "@/components/dashboard/halaman-profil";

export const metadata: Metadata = { title: "Perusahaan" };

export default function Page() {
  return <HalamanProfil bagian="perusahaan" />;
}
