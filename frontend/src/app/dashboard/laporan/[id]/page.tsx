import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HalamanDetailLaporan } from "@/components/dashboard/halaman-detail-laporan";

export const metadata: Metadata = { title: "Detail Laporan" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const angka = Number(id);
  if (!Number.isInteger(angka) || angka <= 0) notFound();
  return <HalamanDetailLaporan id={angka} />;
}
