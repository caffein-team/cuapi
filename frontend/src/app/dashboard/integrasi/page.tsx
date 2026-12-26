import type { Metadata } from "next";
import { HalamanIntegrasi } from "@/components/dashboard/halaman-integrasi";

export const metadata: Metadata = { title: "Integrasi" };

export default function Page() {
  return <HalamanIntegrasi />;
}
