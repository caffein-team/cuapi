import type { Metadata } from "next";
import { PilihanHarga } from "@/components/situs/pilihan-harga";
import { Seksi, TanyaJawab } from "@/components/situs/potongan";

export const metadata: Metadata = {
  title: "Harga",
  description: "Pilih paket Gratis, Profesional, atau Enterprise Cuapi. Bayar bulanan atau tahunan lewat Xendit.",
};

const pertanyaan: [string, string][] = [
  ["Apakah biaya iklan termasuk dalam paket?", "Tidak. Anda membayar biaya iklan langsung ke Meta, Google, atau TikTok."],
  [
    "Berapa penghematan jika membayar tahunan?",
    "Anda menghemat dua bulan biaya langganan: Rp598.000 untuk Profesional atau Rp2.598.000 untuk Enterprise.",
  ],
  [
    "Bagaimana cara membayar langganan?",
    "Buka Langganan → Pilih paket. Selesaikan pembayaran lewat Xendit. Dalam mode simulasi, klik Tandai lunas pada invoice.",
  ],
  [
    "Apakah paket Gratis memerlukan kartu kredit?",
    "Tidak. Paket Gratis berlaku selamanya dan bisa ditingkatkan kapan saja.",
  ],
  ["Apakah batas paket sudah berlaku?", "Selama demo, semua fitur dapat dicoba sesuai izin anggota tim."],
  [
    "Bisakah saya berhenti berlangganan?",
    "Bisa. Batalkan dari halaman Langganan. Perusahaan kembali ke paket Gratis dan data Anda tetap tersimpan.",
  ],
];

export default function Harga() {
  return (
    <>
      <PilihanHarga />
      <Seksi>
        <TanyaJawab judul="Soal harga dan pembayaran" isi={pertanyaan} />
      </Seksi>
    </>
  );
}
