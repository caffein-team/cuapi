"use client";

import { Calendar, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { TombolTema } from "@/components/bersama/tombol-tema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { API_URL } from "@/lib/konfigurasi";
import { cn } from "@/lib/utils";
import { useSidebarBuka } from "./sidebar-buka";

export function Halaman({ judul, keterangan, induk, periode, kepalaTersembunyiDiHp, children }: {
  judul: string;
  keterangan: string;
  induk?: { nama: string; tujuan: string };
  periode?: string;
  kepalaTersembunyiDiHp?: boolean;
  children: ReactNode;
}) {
  const { buka, ubah } = useSidebarBuka();
  return (
    <>
      <header
        className={cn(
          "flex-col items-start gap-4 lebar:flex lebar:flex-row lebar:justify-between",
          kepalaTersembunyiDiHp ? "hidden" : "flex",
        )}
      >
        <div className="flex min-w-0 items-start gap-4">
          {!buka && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              data-tombol-sidebar
              aria-label="Tampilkan sidebar"
              title="Tampilkan sidebar"
              onClick={ubah}
              className="hidden lebar:inline-flex"
            >
              <PanelLeftOpen aria-hidden="true" />
            </Button>
          )}
          <div className="flex min-w-0 flex-col gap-1">
            {induk && (
              <nav aria-label="Remah roti" className="flex items-center gap-2 text-muted-foreground">
                <Link href={induk.tujuan} className="inline-flex min-h-11 items-center font-medium text-primary underline hover:text-foreground">
                  {induk.nama}
                </Link>
                <span aria-hidden="true">›</span>
                <span aria-current="page">{judul}</span>
              </nav>
            )}
            <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.01em]">{judul}</h1>
            <p className="text-muted-foreground">{keterangan}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {!API_URL && <Badge variant="netral">Data contoh</Badge>}
          {periode && (
            <p className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-card px-3 font-medium whitespace-nowrap">
              <Calendar aria-hidden="true" className="size-4" />
              {periode}
            </p>
          )}
          <TombolTema />
        </div>
      </header>
      {children}
    </>
  );
}
