import type { Metadata } from "next";
import { HalamanImpor } from "@/components/dashboard/halaman-impor";

export const metadata: Metadata = { title: "Impor Data" };

export default function Page() {
  return <HalamanImpor />;
}
