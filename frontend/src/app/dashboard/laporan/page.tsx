import type { Metadata } from "next";
import { HalamanLaporan } from "@/components/dashboard/halaman-laporan";

export const metadata: Metadata = { title: "Laporan" };

export default function Page() {
  return <HalamanLaporan />;
}
