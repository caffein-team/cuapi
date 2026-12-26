import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function TidakDitemukan() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-start justify-center gap-4 px-4">
      <h1 className="text-[28px] leading-9 font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-muted-foreground">Alamatnya salah atau halamannya sudah dipindahkan.</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/dashboard">Buka dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
