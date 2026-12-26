"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CatatanHarga, DuaPaket, type HargaToko } from "./paket";
import { JudulUtama, WADAH } from "./potongan";

const HARGA: Record<"Bulanan" | "Tahunan", HargaToko> = {
  Bulanan: { harga: "Rp99.000", per: "/ bulan", keterangan: "Ditagih setiap bulan." },
  Tahunan: { harga: "Rp990.000", per: "/ tahun", keterangan: "Setara Rp82.500 per bulan." },
};

export function PilihanHarga() {
  const [periode, setPeriode] = useState<keyof typeof HARGA>("Bulanan");
  return (
    <section className="py-12 web:pt-16 web:pb-14">
      <div className={cn(WADAH, "flex flex-col gap-8")}>
        <div className="flex flex-col gap-6 web:flex-row web:items-end web:justify-between web:gap-10">
          <div className="flex max-w-[700px] flex-col gap-3.5">
            <JudulUtama>Dua paket, tanpa potongan dari penjualan</JudulUtama>
            <p className="text-lg leading-7 text-muted-foreground">
              Bayar biaya tetap. Cuapi tidak mengambil persentase dari omzet atau anggaran iklan Anda.
            </p>
          </div>
          <div role="group" aria-label="Periode bayar" className="flex shrink-0 gap-1 rounded-[10px] border bg-card p-1">
            {(Object.keys(HARGA) as (keyof typeof HARGA)[]).map((nama) => (
              <button
                key={nama}
                type="button"
                aria-pressed={periode === nama}
                onClick={() => setPeriode(nama)}
                className={cn(
                  "min-h-11 flex-auto rounded-[7px] px-5 text-[15px] font-semibold",
                  periode === nama ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {nama}
              </button>
            ))}
          </div>
        </div>
        <DuaPaket toko={HARGA[periode]} />
        <CatatanHarga />
      </div>
    </section>
  );
}
