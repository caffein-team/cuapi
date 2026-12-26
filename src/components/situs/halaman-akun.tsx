import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/bersama/logo";
import { Button } from "@/components/ui/button";
import { adaClerk } from "@/lib/konfigurasi";

/** Bingkai halaman masuk dan daftar. Isinya komponen Clerk, atau penjelasan kalau Clerk belum dipasang. */
export function HalamanAkun({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center gap-8 px-4 py-10">
      <Link href="/" aria-label="Cuapi, ke beranda" className="inline-flex min-h-11 items-center rounded-lg">
        <Logo />
      </Link>
      {adaClerk ? (
        children
      ) : (
        <div className="flex w-full max-w-[420px] flex-col gap-4 rounded-[10px] border bg-card p-6">
          <h1 className="text-[22px] leading-[30px] font-semibold">Login belum aktif</h1>
          <p className="text-muted-foreground">
            Sekarang Cuapi masih memakai data contoh, jadi dashboard bisa dibuka tanpa akun.
          </p>
          <Button asChild size="lg">
            <Link href="/dashboard">Buka dashboard contoh</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">Kembali ke beranda</Link>
          </Button>
        </div>
      )}
    </main>
  );
}
