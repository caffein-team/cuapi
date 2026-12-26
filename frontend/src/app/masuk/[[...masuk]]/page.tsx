import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { HalamanAkun } from "@/components/situs/halaman-akun";

export const metadata: Metadata = { title: "Masuk" };

export default function Page() {
  return (
    <HalamanAkun>
      <SignIn path="/masuk" signUpUrl="/daftar" fallbackRedirectUrl="/dashboard" />
    </HalamanAkun>
  );
}
