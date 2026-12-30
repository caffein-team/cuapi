import type { Metadata } from "next";
import { Suspense } from "react";
import { HalamanLangganan } from "@/components/dashboard/halaman-langganan";

export const metadata: Metadata = { title: "Langganan & Tagihan" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <HalamanLangganan />
    </Suspense>
  );
}
