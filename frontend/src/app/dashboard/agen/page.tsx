import type { Metadata } from "next";
import { Suspense } from "react";
import { HalamanAgen } from "@/components/dashboard/halaman-agen";

export const metadata: Metadata = { title: "Agen AI" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <HalamanAgen />
    </Suspense>
  );
}
