import type { Metadata } from "next";
import { Suspense } from "react";
import { FormVerifikasi } from "@/components/auth/form-verifikasi";

export const metadata: Metadata = {
  title: "Verifikasi Email",
  description: "Masukkan kode OTP 6 digit untuk mengaktifkan akun Cuapi Anda.",
};

export default function HalamanVerifikasi() {
  return (
    <Suspense fallback={null}>
      <FormVerifikasi />
    </Suspense>
  );
}
