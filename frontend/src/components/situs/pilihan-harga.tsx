"use client";

import Link from "next/link";
import { useState } from "react";
import { usePaket } from "@/lib/api/hooks";
import { PAKET_BAWAAN } from "@/lib/paket";
import type { BillingCycle, Paket } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { CatatanHarga, TigaPaket } from "./paket";
import { JudulSeksi, JudulUtama, Seksi, WADAH } from "./potongan";

function ToggleSiklus({ nilai, onChange }: { nilai: BillingCycle; onChange: (nilai: BillingCycle) => void }) {
  const opsi: { nilai: BillingCycle; label: string }[] = [
    { nilai: "monthly", label: "Bulanan" },
    { nilai: "yearly", label: "Tahunan" },
  ];
  return (
    <div role="group" aria-label="Siklus pembayaran" className="flex shrink-0 gap-1 self-start rounded-[10px] border bg-card p-1 web:self-auto">
      {opsi.map((o) => (
        <button
          key={o.nilai}
          type="button"
          aria-pressed={nilai === o.nilai}
          onClick={() => onChange(o.nilai)}
          className={cn(
            "inline-flex min-h-11 flex-auto items-center gap-1.5 rounded-[7px] px-5 text-[15px] font-semibold transition-colors",
            nilai === o.nilai ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {o.label}
          {o.nilai === "yearly" && (
            <span className={cn("text-[10px] font-bold tracking-wide", nilai === "yearly" ? "text-primary-foreground/85" : "text-primary")}>
              HEMAT 2 BLN
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function useDaftarPaket(): { paket: Paket[]; gagal: boolean } {
  const kueri = usePaket();
  return {
    paket: kueri.data?.plans?.length ? kueri.data.plans : PAKET_BAWAAN,
    gagal: kueri.isError,
  };
}

/** Blok harga lengkap untuk halaman /harga. */
export function PilihanHarga() {
  const [siklus, setSiklus] = useState<BillingCycle>("monthly");
  const { paket, gagal } = useDaftarPaket();

  return (
    <section className="py-12 web:pt-16 web:pb-14">
      <div className={cn(WADAH, "flex flex-col gap-8")}>
        <div className="flex flex-col gap-6 web:flex-row web:items-end web:justify-between web:gap-10">
          <div className="flex max-w-[720px] flex-col gap-3.5">
            <JudulUtama>Tiga paket, mulai dari gratis</JudulUtama>
            <p className="text-lg leading-7 text-muted-foreground">
              Bayar biaya tetap per workspace. Cuapi tidak mengambil persentase dari omzet atau anggaran iklan Anda.
            </p>
            <Link href="/harga/perbandingan" className="w-fit font-medium text-primary hover:underline">Bandingkan fitur paket →</Link>
          </div>
          <ToggleSiklus nilai={siklus} onChange={setSiklus} />
        </div>
        <TigaPaket paket={paket} siklus={siklus} />
        <div className="flex flex-col gap-2">
          <CatatanHarga />
          {gagal && (
            <p className="text-sm text-muted-foreground">
              Server harga sedang tidak dapat dihubungi — menampilkan daftar harga standar. Harga final tetap dihitung di server saat checkout.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Ringkasan paket di halaman beranda. */
export function PaketBeranda() {
  const [siklus, setSiklus] = useState<BillingCycle>("monthly");
  const { paket, gagal } = useDaftarPaket();

  return (
    <Seksi id="harga" putih>
      <div className="flex flex-col gap-6 web:flex-row web:items-end web:justify-between web:gap-10">
        <JudulSeksi
          judul="Mulai gratis, naikkan paket saat tim dan akun iklan bertambah"
          keterangan="Setiap paket mencakup dashboard tiga platform, agen AI, dan laporan. Upgrade kapan pun lewat invoice Xendit."
        />
        <ToggleSiklus nilai={siklus} onChange={setSiklus} />
      </div>
      <TigaPaket paket={paket} siklus={siklus} />
      <div className="flex flex-col gap-4 web:flex-row web:items-center web:justify-between">
        <CatatanHarga />
        <Link href="/harga" className="inline-flex min-h-11 shrink-0 items-center font-semibold text-primary underline underline-offset-2 hover:text-foreground">
          Bandingkan isi paket
        </Link>
      </div>
      {gagal && (
        <p className="text-sm text-muted-foreground">Server harga sedang tidak dapat dihubungi — menampilkan daftar harga standar.</p>
      )}
    </Seksi>
  );
}
