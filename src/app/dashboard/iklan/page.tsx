import type { Metadata } from "next";
import { HalamanIklan } from "@/components/dashboard/halaman-iklan";

export const metadata: Metadata = { title: "Performa Iklan" };

export default function Page() {
  return <HalamanIklan />;
}
