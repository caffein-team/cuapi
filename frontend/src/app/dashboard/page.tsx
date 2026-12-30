import type { Metadata } from "next";
import { HalamanRingkasan } from "@/components/dashboard/ringkasan";

export const metadata: Metadata = { title: "Ringkasan" };

export default function Page() {
  return <HalamanRingkasan />;
}
