import type { Metadata } from "next";
import { Tabel } from "@/components/bersama/tabel";
import { PilihanHarga } from "@/components/situs/pilihan-harga";
import { Ada, JudulSeksi, Seksi, TanyaJawab } from "@/components/situs/potongan";

export const metadata: Metadata = { title: "Harga", description: "Paket Gratis dan Toko, tanpa potongan dari penjualan." };

const ISI: [string, string | boolean, string | boolean][] = [
  ["Marketplace", "1", "3"],
  ["Produk", "Sampai 10", "Sampai 500"],
  ["Laba per produk", true, true],
  ["Simulasi harga jual", true, true],
  ["Performa iklan per marketplace", false, true],
  ["Media iklan terhubung", false, "Google, Meta, TikTok Ads"],
  ["Pasang iklan dari Cuapi", false, true],
  ["Pertanyaan ke Agen Cuapi", "20 per bulan", "300 per bulan"],
  ["Usulan anggaran iklan", false, true],
  ["Catatan persetujuan", false, true],
];

const PERTANYAAN: [string, string][] = [
  ["Apakah biaya iklan termasuk dalam paket?", "Tidak. Biaya iklan tetap Anda bayar langsung ke marketplace atau media iklan. Paket Cuapi hanya untuk pemakaian aplikasinya."],
  ["Kapan pembayaran dibuka?", "Belum ada tanggalnya. Sekarang Cuapi masih prototipe, jadi belum ada tagihan apa pun."],
  ["Berapa hemat kalau bayar tahunan?", "Rp198.000. Paket Toko Rp99.000 per bulan menjadi Rp1.188.000 setahun, sedangkan paket tahunannya Rp990.000."],
];

const tulis = (nilai: string | boolean) => (typeof nilai === "string" ? nilai : <Ada nilai={nilai} />);

export default function Harga() {
  return (
    <>
      <PilihanHarga />
      <Seksi className="py-6 web:py-6">
        <JudulSeksi judul="Perbandingan isi paket" />
        <div className="rounded-[10px] border bg-card px-4 py-3 web:px-6">
          <Tabel
            label="Perbandingan isi paket"
            baris={ISI}
            kunci={([nama]) => nama}
            kolom={[
              { judul: "Isi", isi: ([nama]) => nama, lebar: "44%" },
              { judul: "Gratis", isi: ([, gratis]) => tulis(gratis) },
              { judul: "Toko", isi: ([, , toko]) => tulis(toko) },
            ]}
          />
        </div>
      </Seksi>
      <Seksi>
        <TanyaJawab judul="Soal harga dan pembayaran" isi={PERTANYAAN} />
      </Seksi>
    </>
  );
}
