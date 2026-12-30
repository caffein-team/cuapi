import type { Metadata } from "next";
import { HalamanRingkasan } from "@/components/dashboard/ringkasan";

export const metadata: Metadata = { title: "Kampanye teratas" };

export default function Page() {
  return <HalamanRingkasan bagian="teratas" />;
}
