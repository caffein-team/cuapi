import type { Metadata } from "next";
import { HalamanAgen } from "@/components/dashboard/halaman-agen";

export const metadata: Metadata = { title: "Tanya Agen" };

export default function Page() {
  return <HalamanAgen />;
}
