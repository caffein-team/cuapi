import type { Metadata } from "next";
import { HalamanRingkasan } from "@/components/dashboard/ringkasan";

export const metadata: Metadata = { title: "Riwayat performa" };

export default function Page() {
  return <HalamanRingkasan bagian="riwayat" />;
}
