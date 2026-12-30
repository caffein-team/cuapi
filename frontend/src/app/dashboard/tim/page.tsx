import type { Metadata } from "next";
import { HalamanTim } from "@/components/dashboard/halaman-tim";

export const metadata: Metadata = { title: "Anggota tim" };

export default function Page() {
  return <HalamanTim />;
}
