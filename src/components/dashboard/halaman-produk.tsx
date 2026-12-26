"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { NilaiLaba } from "@/components/bersama/nilai-laba";
import { Tabel } from "@/components/bersama/tabel";
import { UntungRugi } from "@/components/bersama/untung-rugi";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useProduk } from "@/lib/api/hooks";
import { angka, rupiah, rupiahLaba } from "@/lib/format";
import type { DetailProduk } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { Halaman } from "./halaman";
import { Berdampingan, GagalMuat, JudulKartu, Kartu, Memuat } from "./kartu";

const LANGKAH = 1_000;
const RINGKASAN = { nama: "Ringkasan", tujuan: "/dashboard" };

function Simulasi({ data }: { data: DetailProduk }) {
  const [harga, setHarga] = useState(data.harga);
  const min = Math.round((data.harga * 0.9) / LANGKAH) * LANGKAH;
  const maks = Math.round((data.harga * 1.3) / LANGKAH) * LANGKAH;
  const biaya = data.hpp + data.biayaMarketplace + data.kemasan + data.iklanPerPesanan;
  const hasil = harga - biaya;
  const ubah = (n: number) => setHarga(Math.max(min, Math.min(maks, n)));

  return (
    <Berdampingan className="items-stretch">
      <Kartu className="lebar:flex-7">
        <UntungRugi
          judul={hasil < 0 ? `Rugi ${rupiah(-hasil)} tiap unit` : hasil > 0 ? `Untung ${rupiah(hasil)} tiap unit` : "Impas, tidak untung atau rugi"}
          keterangan={
            hasil < 0
              ? "Uang keluar lebih besar dari harga jual"
              : hasil > 0
                ? "Harga jual lebih besar dari uang keluar"
                : "Harga jual sama dengan uang keluar"
          }
          labelMasuk="Uang masuk, dari harga jual"
          labelKeluar="Uang keluar per unit"
          masuk={harga}
          skala={maks}
          pengeluaran={[
            { nama: "HPP", nilai: data.hpp, warna: "biaya" },
            { nama: "Biaya marketplace", nilai: data.biayaMarketplace, warna: "biaya" },
            { nama: "Kemasan dan operasional", nilai: data.kemasan, warna: "biaya" },
            { nama: "Iklan", nilai: data.iklanPerPesanan, warna: "iklan" },
          ]}
        />
      </Kartu>
      <Kartu className="lebar:flex-5">
        <JudulKartu judul="Simulasi harga jual" keterangan={`Harga sekarang ${rupiah(data.harga)}`} />
        <div className="flex flex-col gap-1">
          <p id="label-harga" className="font-medium">Harga jual</p>
          <p className="text-[28px] leading-9 font-bold">{rupiah(harga)}</p>
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" size="icon" aria-label="Turunkan Rp1.000" disabled={harga <= min} onClick={() => ubah(harga - LANGKAH)}>
              <Minus aria-hidden="true" />
            </Button>
            <Slider aria-labelledby="label-harga" min={min} max={maks} step={LANGKAH} value={[harga]} onValueChange={([n]) => ubah(n)} />
            <Button type="button" variant="outline" size="icon" aria-label="Naikkan Rp1.000" disabled={harga >= maks} onClick={() => ubah(harga + LANGKAH)}>
              <Plus aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div role="status" className={cn("flex flex-col gap-1 rounded-lg p-3.5", hasil < 0 ? "bg-rugi-lembut text-destructive" : "bg-accent text-primary")}>
          <span className="font-medium">Perkiraan hasil per unit</span>
          <span className="text-2xl leading-8 font-bold">{rupiahLaba(hasil)}</span>
        </div>
        <p className="text-sm leading-5 text-muted-foreground">
          Biaya lain dianggap tetap, termasuk rata-rata iklan {rupiah(data.iklanPerPesanan)} per pesanan. Titik impas {rupiah(biaya)}.
        </p>
        <div>
          <Button type="button" variant="outline" onClick={() => setHarga(data.harga)}>Kembali ke harga sekarang</Button>
        </div>
      </Kartu>
    </Berdampingan>
  );
}

export function HalamanProduk({ id }: { id: string }) {
  const { data, error, refetch } = useProduk(id);
  return (
    <Halaman
      judul={data?.nama ?? "Detail produk"}
      keterangan={data ? `SKU ${data.sku}. Geser harga untuk melihat kapan produk ini untung.` : "Rincian biaya dan simulasi harga per unit."}
      induk={RINGKASAN}
      periode="1–28 Juni 2026"
    >
      {data ? (
        <>
          <Simulasi key={data.id} data={data} />
          <Kartu>
            <JudulKartu judul="Hasil per marketplace" keterangan="Biaya iklan per pesanan dihitung dari belanja iklan dibagi jumlah pesanan." />
            <Tabel
              label="Hasil per marketplace"
              baris={data.marketplace}
              kunci={(m) => m.nama}
              kolom={[
                { judul: "Marketplace", isi: (m) => m.nama },
                { judul: "Pesanan", isi: (m) => angka(m.pesanan), kanan: true },
                { judul: "Iklan per pesanan", isi: (m) => rupiah(m.iklanPerPesanan), kanan: true },
                { judul: "Omzet", isi: (m) => rupiah(m.omzet), kanan: true },
                { judul: "Laba", isi: (m) => <NilaiLaba nilai={m.laba} />, kanan: true },
              ]}
            />
          </Kartu>
        </>
      ) : error ? (
        <GagalMuat pesan={error.message} ulangi={() => void refetch()}>
          <Button asChild variant="outline">
            <Link href={RINGKASAN.tujuan}>Kembali ke Ringkasan</Link>
          </Button>
        </GagalMuat>
      ) : (
        <Memuat kartu={2} />
      )}
    </Halaman>
  );
}
