"use client";

import { BatasIklan } from "@/components/bersama/batang";
import { NilaiLaba } from "@/components/bersama/nilai-laba";
import { Tabel } from "@/components/bersama/tabel";
import { usePerformaIklan } from "@/lib/api/hooks";
import { angka, kali, persen, rupiah } from "@/lib/format";
import type { PerformaIklan } from "@/lib/tipe";
import { GrafikIklan } from "./grafik-iklan";
import { Halaman } from "./halaman";
import { Berdampingan, Isi, JudulKartu, Kartu, Peringatan } from "./kartu";

function Metrik({ data }: { data: PerformaIklan }) {
  const daftar = [
    ["Biaya iklan", rupiah(data.biaya), `${persen((data.biaya / data.omzet) * 100)} dari omzet`],
    ["Iklan per pesanan", rupiah(Math.round(data.biaya / data.pesanan)), `Rata-rata ${angka(data.pesanan)} pesanan`],
    ["ROAS", kali(data.omzet / data.biaya), "Omzet dibagi biaya iklan"],
    ["Klik", angka(data.klik), `CTR ${persen((data.klik / data.tayangan) * 100)}`],
  ];
  return (
    <section aria-label="Metrik utama">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border bg-border luas:grid-cols-4">
        {daftar.map(([nama, nilai, keterangan]) => (
          <div key={nama} className="flex min-w-0 flex-col gap-1 bg-card p-4 lebar:px-6 lebar:py-5">
            <dt className="font-medium text-muted-foreground">{nama}</dt>
            <dd className="text-[clamp(16px,4.8cqw,20px)] leading-7 font-semibold whitespace-nowrap luas:text-[26px] luas:leading-[34px]">{nilai}</dd>
            <dd className="text-[13px] leading-[18px] text-muted-foreground">{keterangan}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function HalamanIklan() {
  const kueri = usePerformaIklan();
  return (
    <Halaman judul="Performa Iklan" keterangan="Lihat biaya iklan, hasilnya, dan sisa laba tiap marketplace." periode="1–28 Juni 2026">
      <Isi kueri={kueri}>
        {(data) => {
          const lewat = data.batasAman.find((p) => p.iklanPerPesanan > p.sisaPerUnit);
          return (
            <>
              <Metrik data={data} />
              {lewat && (
                <Peringatan
                  jenis="rugi"
                  judul={`Iklan ${lewat.produk} melewati batas`}
                  keterangan={`${rupiah(lewat.iklanPerPesanan)} per pesanan, sisa sebelum iklan hanya ${rupiah(lewat.sisaPerUnit)}`}
                  tujuan="/dashboard/agen"
                  aksi="Tinjau usulan"
                />
              )}
              <Berdampingan className="items-stretch">
                <Kartu className="lebar:flex-1">
                  <JudulKartu
                    judul="Batas aman iklan per pesanan"
                    keterangan="Garis menandai sisa per unit sebelum iklan. Lewat garis berarti rugi."
                  />
                  <BatasIklan data={data.batasAman.map((p) => ({ ...p, nama: p.produk }))} />
                </Kartu>
                <Kartu className="lebar:flex-1">
                  <JudulKartu judul="Laba yang terpakai untuk iklan" keterangan="Laba sebelum iklan per minggu, dalam juta rupiah" />
                  <GrafikIklan data={data.mingguan} />
                </Kartu>
              </Berdampingan>
              <Kartu>
                <JudulKartu judul="Hasil iklan per marketplace" keterangan="Diurutkan dari iklan per pesanan tertinggi" />
                <Tabel
                  label="Hasil iklan per marketplace"
                  tumpuk="lebar"
                  baris={data.marketplace.toSorted((a, b) => b.biaya / b.pesanan - a.biaya / a.pesanan)}
                  kunci={(m) => m.nama}
                  kolom={[
                    { judul: "Marketplace", isi: (m) => m.nama, lebar: "14%" },
                    { judul: "Tayangan", isi: (m) => angka(m.tayangan), kanan: true, lebar: "11%" },
                    { judul: "Klik", isi: (m) => angka(m.klik), kanan: true, lebar: "9%" },
                    { judul: "CTR", isi: (m) => persen((m.klik / m.tayangan) * 100), kanan: true, lebar: "8%" },
                    { judul: "Biaya iklan", isi: (m) => rupiah(m.biaya), kanan: true, lebar: "15%" },
                    { judul: "Iklan per pesanan", isi: (m) => rupiah(Math.round(m.biaya / m.pesanan)), kanan: true, lebar: "14%" },
                    { judul: "ROAS", isi: (m) => kali(m.omzet / m.biaya), kanan: true, lebar: "9%" },
                    { judul: "Laba", isi: (m) => <NilaiLaba nilai={m.laba} />, kanan: true, lebar: "20%" },
                  ]}
                />
              </Kartu>
            </>
          );
        }}
      </Isi>
    </Halaman>
  );
}
