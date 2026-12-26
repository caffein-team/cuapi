"use client";

import { ChevronRight, LayoutDashboard, Megaphone, MessageCircle, PanelLeftClose, Plug, Upload, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/bersama/logo";
import { useAgen, useProfil } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";
import { useSidebarBuka } from "./sidebar-buka";

const MENU: { tujuan: string; nama: string; pendek: string; Ikon: LucideIcon }[] = [
  { tujuan: "/dashboard", nama: "Ringkasan", pendek: "Ringkasan", Ikon: LayoutDashboard },
  { tujuan: "/dashboard/iklan", nama: "Performa Iklan", pendek: "Iklan", Ikon: Megaphone },
  { tujuan: "/dashboard/agen", nama: "Tanya Agen", pendek: "Agen", Ikon: MessageCircle },
  { tujuan: "/dashboard/integrasi", nama: "Integrasi", pendek: "Integrasi", Ikon: Plug },
  { tujuan: "/dashboard/impor", nama: "Impor Data", pendek: "Impor", Ikon: Upload },
];

const aktif = (tujuan: string, jalur: string) =>
  tujuan === "/dashboard" ? jalur === tujuan || jalur.startsWith("/dashboard/produk") : jalur.startsWith(tujuan);

export const inisial = (nama: string) =>
  nama.trim().split(/\s+/).slice(0, 2).map((kata) => kata[0]?.toUpperCase()).join("") || "T";

function Avatar({ nama }: { nama: string }) {
  return (
    <span aria-hidden="true" className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-full bg-white text-[13px] font-bold text-[#0b3b2e]">
      {inisial(nama)}
    </span>
  );
}

function JumlahUsulan({ jumlah, className }: { jumlah: number; className?: string }) {
  if (!jumlah) return null;
  return (
    <span className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f0a94a] px-1.5 text-xs font-bold text-[#16202e]", className)}>
      {jumlah}
      <span className="sr-only"> usulan menunggu</span>
    </span>
  );
}

export function Kerangka({ children, pratinjau = false }: { children: ReactNode; pratinjau?: boolean }) {
  const lokasi = usePathname();
  const jalur = pratinjau ? "/dashboard" : lokasi;
  const { buka, ubah } = useSidebarBuka();
  const usulan = useAgen().data?.usulan.status === "menunggu" ? 1 : 0;
  const profil = useProfil().data;
  const toko = profil?.profil.toko ?? "Toko Online";
  const chat = jalur.startsWith("/dashboard/agen");
  const tampil = buka || pratinjau;

  return (
    <div className="@container/dashboard text-[15px] leading-[22px]">
      <div className={cn("flex flex-col bg-background lebar:flex-row", !pratinjau && "min-h-dvh")}>
        {!pratinjau && (
          <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-3">
            Langsung ke isi
          </a>
        )}

        {tampil && (
          <aside
            className={cn(
              "hidden w-58 shrink-0 flex-col bg-sidebar text-sidebar-foreground [--ring:#ffffff] lebar:flex",
              pratinjau ? "min-h-full" : "sticky top-0 h-dvh overflow-y-auto",
            )}
          >
            <div className="flex items-center justify-between px-4 pt-6">
              <Logo terang />
              <button
                type="button"
                data-tombol-sidebar
                aria-label="Sembunyikan sidebar"
                title="Sembunyikan sidebar"
                onClick={ubah}
                className="inline-flex size-11 items-center justify-center rounded-lg border border-white/35 hover:bg-white/12"
              >
                <PanelLeftClose aria-hidden="true" className="size-[18px]" />
              </button>
            </div>
            <nav aria-label="Menu utama" className="flex flex-col gap-1 px-4 py-7">
              {MENU.map(({ tujuan, nama, Ikon }) => {
                const kini = aktif(tujuan, jalur);
                return (
                  <Link
                    key={tujuan}
                    href={tujuan}
                    aria-current={kini ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3",
                      kini ? "bg-white/15 font-semibold" : "font-medium text-sidebar-redup hover:bg-white/9 hover:text-white",
                    )}
                  >
                    <Ikon aria-hidden="true" className="size-[18px]" />
                    <span className="flex-1">{nama}</span>
                    {tujuan === "/dashboard/agen" && <JumlahUsulan jumlah={usulan} />}
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/dashboard/profil"
              title="Buka profil"
              aria-current={jalur === "/dashboard/profil" ? "page" : undefined}
              className="mx-4 mt-auto mb-5 flex items-center gap-2.5 rounded-xl border border-white/40 p-2.5 hover:border-white hover:bg-white/12 aria-[current=page]:bg-white/15"
            >
              <Avatar nama={toko} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold">{toko}</span>
                <span className="text-[13px] leading-[18px] text-sidebar-redup">{profil?.marketplace.length ?? 3} marketplace</span>
              </span>
              <ChevronRight aria-hidden="true" className="ml-auto size-4 shrink-0" />
            </Link>
          </aside>
        )}

        <div className={cn("items-center justify-between bg-sidebar px-4 py-2 text-sidebar-foreground [--ring:#ffffff] lebar:hidden", chat ? "hidden" : "flex")}>
          <Logo terang />
          <Link href="/dashboard/profil" aria-label={`Profil ${toko}`} className="inline-flex size-11 items-center justify-center rounded-lg">
            <Avatar nama={toko} />
          </Link>
        </div>

        <main
          id={pratinjau ? undefined : "isi"}
          tabIndex={-1}
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-4 outline-none lebar:gap-5 lebar:px-9 lebar:pt-7 lebar:pb-10",
            chat ? "p-0" : "p-4",
          )}
        >
          {children}
        </main>

        {!chat && (
          <nav
            aria-label="Menu bawah"
            className="sticky bottom-0 z-20 grid grid-cols-5 border-t bg-card px-1 pt-0.5 pb-[env(safe-area-inset-bottom)] lebar:hidden"
          >
            {MENU.map(({ tujuan, pendek, Ikon }) => {
              const kini = aktif(tujuan, jalur);
              return (
                <Link
                  key={tujuan}
                  href={tujuan}
                  aria-current={kini ? "page" : undefined}
                  className={cn(
                    "flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-lg text-xs",
                    kini ? "font-semibold text-primary" : "font-medium text-muted-foreground",
                  )}
                >
                  <span className={cn("relative inline-flex h-7 w-14 items-center justify-center rounded-full", kini && "bg-accent")}>
                    <Ikon aria-hidden="true" className="size-5" />
                    {tujuan === "/dashboard/agen" && <JumlahUsulan jumlah={usulan} className="absolute -top-1 right-1" />}
                  </span>
                  {pendek}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
