import type { Metadata } from "next";
import { HalamanKampanye } from "@/components/dashboard/halaman-kampanye";

export const metadata: Metadata = { title: "Kampanye" };

export default function Page() {
  return <HalamanKampanye />;
}
