import type { Metadata } from "next";
import { Suspense } from "react";
import { FormDaftar } from "@/components/auth/form-daftar";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun Cuapi gratis untuk tim media buying Anda. Verifikasi email dengan kode OTP.",
};

export default function HalamanDaftar() {
  return (
    <Suspense fallback={null}>
      <FormDaftar />
    </Suspense>
  );
}
