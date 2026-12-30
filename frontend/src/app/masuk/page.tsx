import type { Metadata } from "next";
import { Suspense } from "react";
import { FormMasuk } from "@/components/auth/form-masuk";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke dashboard Cuapi untuk memantau Meta Ads, Google Ads, dan TikTok Ads dalam satu tampilan.",
};

export default function HalamanMasuk() {
  return (
    <Suspense fallback={null}>
      <FormMasuk />
    </Suspense>
  );
}
