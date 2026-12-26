import type { Metadata } from "next";
import Link from "next/link";
import { Fitur } from "@/components/situs/fitur";
import { Hero } from "@/components/situs/hero";
import { Kenapa } from "@/components/situs/kenapa";
import { CatatanHarga, DuaPaket } from "@/components/situs/paket";
import { JudulSeksi, Seksi, TanyaJawab } from "@/components/situs/potongan";

export const metadata: Metadata = { title: { absolute: "Cuapi | Hitung laba bersih toko marketplace" } };

const LANGKAH = [
  ["Hubungkan toko", "Sambungkan marketplace dan media iklan dari halaman Integrasi."],
  ["Isi HPP", "Masukkan harga pokok per unit untuk tiap produk."],
  ["Cek laba", "Lihat produk dan marketplace yang untung atau rugi."],
  ["Atur iklan", "Setujui usulan agen, atau pasang iklan baru dari Cuapi."],
];

const PERTANYAAN: [string, string][] = [
  ["Apakah Cuapi terhubung langsung ke akun marketplace?", "Ya, lewat halaman Integrasi. Anda masuk di halaman resmi marketplace, jadi Cuapi tidak melihat kata sandi toko. Di prototipe ini koneksinya masih simulasi. Laporan CSV atau XLSX juga tetap bisa diunggah."],
  ["Bagaimana laba dihitung?", "Harga jual dikurangi HPP, biaya marketplace, kemasan dan operasional, lalu biaya iklan. Rinciannya bisa dilihat di halaman tiap produk."],
  ["Kenapa saya harus mengisi HPP sendiri?", "Laporan marketplace tidak memuat harga pokok barang Anda. Tanpa HPP, laba tidak bisa dihitung dengan benar."],
  ["Media iklan apa saja yang bisa dihubungkan?", "Google Ads, Meta Ads untuk Facebook dan Instagram, serta TikTok Ads. Iklan baru dipasang setelah Anda mengonfirmasi produk, media, dan anggarannya."],
  ["Apakah agen bisa mengubah anggaran iklan sendiri?", "Tidak. Agen membuat usulan, lalu menunggu Anda menyetujui atau menolaknya. Di prototipe ini perubahan hanya disimulasikan dan tidak dikirim ke platform iklan."],
  ["Bagaimana kalau laporan gagal diimpor?", "Cuapi menyebutkan kolom yang tidak ditemukan. Perbaiki berkasnya, lalu unggah lagi."],
  ["Apakah angka di dashboard itu data toko asli?", "Bukan. Semua angkanya data contoh, supaya Anda bisa mencoba alurnya sebelum menghubungkan toko."],
];

export default function Beranda() {
  return (
    <>
      <Hero />
      <Fitur />
      <Seksi putih>
        <JudulSeksi judul="Mulai gratis, bayar saat toko butuh lebih" />
        <DuaPaket toko={{ harga: "Rp99.000", per: "/ bulan", keterangan: "Atau Rp990.000 per tahun." }} />
        <div className="flex flex-col gap-4 web:flex-row web:items-center web:justify-between">
          <CatatanHarga />
          <Link href="/harga" className="inline-flex min-h-11 items-center font-semibold text-primary underline hover:text-foreground">
            Bandingkan isi paket
          </Link>
        </div>
      </Seksi>
      <Seksi>
        <Kenapa />
      </Seksi>
      <Seksi putih>
        <JudulSeksi judul="Empat langkah sampai laba toko terlihat" />
        <ol className="grid gap-7 web:grid-cols-4">
          {LANGKAH.map(([judul, isi], i) => (
            <li key={judul} className="flex flex-col gap-2.5 border-t-2 border-primary pt-5">
              <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <h3 className="text-lg leading-[26px] font-semibold">{judul}</h3>
              <p className="text-muted-foreground">{isi}</p>
            </li>
          ))}
        </ol>
      </Seksi>
      <Seksi>
        <TanyaJawab judul="Pertanyaan sebelum mulai" isi={PERTANYAAN} />
      </Seksi>
    </>
  );
}
