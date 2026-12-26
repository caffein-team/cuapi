import type { Metadata } from "next";
import { HalamanRingkasan } from "@/components/dashboard/halaman-ringkasan";

export const metadata: Metadata = { title: "Ringkasan" };

export default function Page() {
  return <HalamanRingkasan />;
}
