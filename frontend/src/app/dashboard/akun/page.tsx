import type { Metadata } from "next";
import { HalamanAkun } from "@/components/dashboard/halaman-akun";

export const metadata: Metadata = { title: "Akun Iklan" };

export default function Page() {
  return <HalamanAkun />;
}
