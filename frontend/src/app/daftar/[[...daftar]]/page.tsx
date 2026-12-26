import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { HalamanAkun } from "@/components/situs/halaman-akun";

export const metadata: Metadata = { title: "Daftar" };

export default function Page() {
  return (
    <HalamanAkun>
      <SignUp path="/daftar" signInUrl="/masuk" fallbackRedirectUrl="/dashboard" />
    </HalamanAkun>
  );
}
