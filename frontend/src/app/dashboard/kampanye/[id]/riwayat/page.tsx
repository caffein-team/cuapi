import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HalamanDetailKampanye } from "@/components/dashboard/halaman-detail-kampanye";

export const metadata: Metadata = { title: "Riwayat kampanye" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const angka = Number(id);
  if (!Number.isInteger(angka) || angka <= 0) notFound();
  return <HalamanDetailKampanye bagian="riwayat" id={angka} />;
}
