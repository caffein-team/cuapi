import type { Metadata } from "next";
import { HalamanRingkasan } from "@/components/dashboard/ringkasan";

export const metadata: Metadata = { title: "Temuan" };

export default function Page() {
  return <HalamanRingkasan bagian="temuan" />;
}
