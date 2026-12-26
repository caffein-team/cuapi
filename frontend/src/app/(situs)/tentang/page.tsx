import { X } from "lucide-react";
import type { Metadata } from "next";
import { UntungRugi } from "@/components/bersama/untung-rugi";
import { DaftarCentang, JudulSeksi, JudulUtama, Seksi, WADAH } from "@/components/situs/potongan";
import { contohRingkasan } from "@/lib/api/contoh";
import { rupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tentang", description: "Kenapa kami membuat Cuapi, cara kerjanya, dan siapa yang membuatnya." };

const TIM = [
  { nama: "Ardiansyah Dhevashidqi Madany", peran: "Project Lead dan Backend Data", tugas: "Database, autentikasi, dan impor laporan." },
  { nama: "Fauzan Adhim Muntazhar", peran: "Business Logic dan QA", tugas: "Perhitungan laba dan pengujian angka." },
  { nama: "Putra Pangestu Wibisono", peran: "AI Engineer", tugas: "Agen, usulan tindakan, dan catatan aktivitas." },
  { nama: "Rakha Ariqah Wijaya", peran: "Frontend dan UI/UX", tugas: "Desain, dashboard, dan percakapan agen." },
];

const inisial = (nama: string) => nama.split(" ").slice(0, 2).map((kata) => kata[0]).join("");

export default function Tentang() {
  const data = contohRingkasan;
  return (
    <>
      <section className="bg-band text-band-foreground">
        <div className={cn(WADAH, "py-14")}>
          <div className="flex max-w-[820px] flex-col gap-4">
            <JudulUtama>Kami membuat Cuapi supaya penjual melihat laba, bukan cuma omzet</JudulUtama>
            <p className="text-lg leading-7 text-band-redup">
              Cuapi adalah prototipe hackathon untuk penjual Indonesia yang berjualan di lebih dari satu marketplace.
            </p>
          </div>
        </div>
      </section>
      <Seksi>
        <div className="flex flex-col gap-8 web:flex-row web:items-center web:gap-14">
          <div className="flex min-w-0 flex-col gap-4 text-muted-foreground web:flex-1 [&_h2]:text-foreground">
            <JudulSeksi judul="Laporan terpisah menyembunyikan kerugian" />
            <p>Penjual menerima laporan penjualan dan iklan dari tiap marketplace secara terpisah. HPP biasanya dicatat di tempat lain lagi.</p>
            <p>
              Akibatnya, produk yang laris bisa terus diiklankan padahal rugi. Di data contoh kami, Kaos polos terjual 200 unit dan tetap rugi
              Rp1.000.000.
            </p>
            <p>Cuapi menyatukan laporan itu, menghitung laba bersih, lalu menunjukkan penyebab ruginya.</p>
          </div>
          <div className="min-w-0 rounded-[10px] border bg-card p-4 text-[15px] leading-[22px] web:flex-1 web:p-6">
            <UntungRugi
              judul={`Toko contoh untung ${rupiah(data.labaBersih)}`}
              keterangan={`Dari omzet ${rupiah(data.omzet)} selama 28 hari`}
              labelMasuk="Uang masuk, dari omzet"
              labelKeluar="Uang keluar, sisanya untung"
              masuk={data.omzet}
              pengeluaran={[
                { nama: "HPP dan biaya jual", nilai: data.biayaProduk, warna: "biaya" },
                { nama: "Iklan", nilai: data.biayaIklan, warna: "iklan" },
              ]}
            />
          </div>
        </div>
      </Seksi>
      <Seksi putih>
        <JudulSeksi judul="Cara Cuapi bekerja" />
        <div className="grid gap-10 web:grid-cols-2 web:gap-12">
          <div className="flex flex-col gap-3.5">
            <h3 className="text-lg leading-[26px] font-semibold">Yang dilakukan Cuapi</h3>
            <DaftarCentang
              isi={[
                "Menghitung laba dari toko yang terhubung atau laporan yang diunggah",
                "Menunjukkan data yang dipakai di tiap jawaban agen",
                "Menulis alasan dan risiko di setiap usulan",
              ]}
            />
          </div>
          <div className="flex flex-col gap-3.5">
            <h3 className="text-lg leading-[26px] font-semibold">Yang tidak dilakukan Cuapi</h3>
            <ul className="flex flex-col gap-2.5">
              {[
                "Mengubah anggaran atau memasang iklan tanpa persetujuan Anda",
                "Meminta kata sandi akun marketplace",
                "Menebak HPP yang belum Anda isi",
              ].map((teks) => (
                <li key={teks} className="flex gap-2.5">
                  <X aria-hidden="true" className="mt-[3px] size-[18px] shrink-0 text-muted-foreground" />
                  <span>{teks}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Seksi>
      <Seksi>
        <JudulSeksi judul="Tim" />
        <ul className="grid gap-x-12 gap-y-7 web:grid-cols-2">
          {TIM.map((t) => (
            <li key={t.nama} className="flex gap-3.5">
              <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border bg-accent font-semibold text-primary">
                {inisial(t.nama)}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <h3 className="text-[17px] font-semibold">{t.nama}</h3>
                <p className="font-medium">{t.peran}</p>
                <p className="text-muted-foreground">{t.tugas}</p>
              </div>
            </li>
          ))}
        </ul>
      </Seksi>
    </>
  );
}
