"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/bersama/logo";
import { TombolTema } from "@/components/bersama/tombol-tema";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WADAH } from "./potongan";

const MENU = [
  { tujuan: "/", nama: "Beranda" },
  { tujuan: "/harga", nama: "Harga" },
  { tujuan: "/tentang", nama: "Tentang" },
];

export function KopSitus() {
  const jalur = usePathname();
  const [buka, setBuka] = useState(false);
  const tutup = () => setBuka(false);

  const tautan = MENU.map(({ tujuan, nama }) => {
    const kini = jalur === tujuan;
    return (
      <Link
        key={tujuan}
        href={tujuan}
        onClick={tutup}
        aria-current={kini ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center rounded-lg px-3.5",
          kini ? "bg-accent font-semibold text-primary" : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        {nama}
      </Link>
    );
  });
  const aksi = (
    <>
      <Button asChild variant="outline">
        <Link href="/masuk">Masuk</Link>
      </Button>
      <Button asChild>
        <Link href="/dashboard">Coba data contoh</Link>
      </Button>
    </>
  );

  return (
    <header className="border-b bg-card text-[15px] leading-[22px]">
      <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-3">
        Langsung ke isi
      </a>
      <div className={cn(WADAH, "flex min-h-18 items-center gap-4")}>
        <Link href="/" aria-label="Cuapi, ke beranda" className="inline-flex min-h-11 items-center rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Menu situs" className="ml-3 hidden gap-1 web:flex">{tautan}</nav>
        <div className="ml-auto flex items-center gap-2">
          <TombolTema ringkas />
          <span className="hidden gap-2 web:flex">{aksi}</span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-expanded={buka}
            aria-controls="menu-hp"
            aria-label={buka ? "Tutup menu" : "Buka menu"}
            onClick={() => setBuka(!buka)}
            className="web:hidden"
          >
            {buka ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>
      <nav id="menu-hp" aria-label="Menu situs" hidden={!buka} className="border-t px-4 pt-2 pb-4 web:hidden">
        <div className="flex flex-col gap-1">{tautan}</div>
        <div className="grid grid-cols-2 gap-2 pt-2">{aksi}</div>
      </nav>
    </header>
  );
}
