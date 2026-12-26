import type { Metadata } from "next";
import { HalamanProduk } from "@/components/dashboard/halaman-produk";

export const metadata: Metadata = { title: "Detail Produk" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HalamanProduk id={id} />;
}
