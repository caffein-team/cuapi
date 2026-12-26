"use client";

import { useCallback, useRef } from "react";
import { Tabel } from "@/components/bersama/tabel";
import { batasi, layarLebar, useGulir } from "./gulir";
import { Ada, JudulSeksi } from "./potongan";

const BANDING: [string, boolean | "Hitung manual"][] = [
  ["Omzet tiap marketplace", true],
  ["HPP ikut dihitung", "Hitung manual"],
  ["Batas aman iklan per produk", "Hitung manual"],
  ["Usulan dengan alasan dan risiko", false],
  ["Catatan keputusan", false],
];

const ALASAN = [
  ["Berhenti di laba, bukan omzet", "Omzet Rp82 juta di contoh ini menyisakan laba Rp5,28 juta. Angka itulah yang Cuapi tampilkan lebih dulu."],
  ["Tiga marketplace, satu cara hitung", "Biaya tiap marketplace dihitung dengan rumus yang sama, jadi hasilnya bisa dibandingkan."],
  ["Anggaran tidak berubah diam-diam", "Agen hanya membuat usulan. Perubahan menunggu Anda menekan Setujui."],
];

export function Kenapa() {
  const kartu = useRef<HTMLDivElement>(null);

  useGulir(
    useCallback((diam) => {
      const el = kartu.current;
      const induk = el?.parentElement?.getBoundingClientRect();
      if (!el || !induk) return;
      const geser = diam || !layarLebar() ? 0 : batasi((induk.top + induk.height / 2 - window.innerHeight / 2) * 0.09, -36, 36);
      el.style.transform = geser ? `translateY(${geser.toFixed(1)}px)` : "";
    }, []),
  );

  return (
    <div className="flex flex-col gap-8 web:flex-row web:items-center web:gap-14">
      <div ref={kartu} className="min-w-0 rounded-[10px] border bg-card px-4 pt-3 pb-4 web:flex-1 web:px-6">
        <Tabel
          label="Perbandingan cara mengecek laba"
          baris={BANDING}
          kunci={([nama]) => nama}
          kolom={[
            { judul: "Yang Anda dapat", isi: ([nama]) => nama, lebar: "42%" },
            { judul: "Cek laporan sendiri", isi: ([, nilai]) => (typeof nilai === "string" ? nilai : <Ada nilai={nilai} />) },
            { judul: "Pakai Cuapi", isi: () => <Ada nilai />, lebar: "24%" },
          ]}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-5 web:flex-1">
        <JudulSeksi judul="Kenapa pilih Cuapi" />
        <div>
          {ALASAN.map(([judul, isi]) => (
            <div key={judul} className="flex flex-col gap-1 border-t py-4">
              <h3 className="text-lg leading-[26px] font-semibold">{judul}</h3>
              <p className="text-muted-foreground">{isi}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
