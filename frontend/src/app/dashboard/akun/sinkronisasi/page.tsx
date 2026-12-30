import type { Metadata } from "next";
import { HalamanAkun } from "@/components/dashboard/halaman-akun";

export const metadata: Metadata = { title: "Riwayat sinkronisasi" };

export default function Page() {
  return <HalamanAkun log />;
}
