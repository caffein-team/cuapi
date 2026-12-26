import type { DataAgen, DataImpor, DataIntegrasi, DataProfil, IdPlatform, JawabanAgen, KampanyeBaru, Keputusan, Profil } from "@/lib/tipe";
import { contohAgen, contohIklan, contohImpor, contohIntegrasi, contohProduk, contohProfil, contohRingkasan } from "./contoh";

/**
 * Backend tiruan di memori browser. Perubahan hilang saat halaman dimuat ulang.
 * Dipakai selama NEXT_PUBLIC_API_URL kosong.
 */

let agen: DataAgen = structuredClone(contohAgen);
let integrasi: DataIntegrasi = structuredClone(contohIntegrasi);
let impor: DataImpor = structuredClone(contohImpor);
let profil: DataProfil = structuredClone(contohProfil);

const tunggu = (ms: number) => new Promise((selesai) => setTimeout(selesai, ms));
const idBaru = () => Math.random().toString(36).slice(2, 10);

async function balas<T>(data: T, ms = 250): Promise<T> {
  await tunggu(ms);
  return structuredClone(data);
}

export const ringkasan = () => balas(contohRingkasan);
export const iklan = () => balas(contohIklan);

export async function produk(id: string) {
  const ada = contohProduk.find((p) => p.id === id);
  await tunggu(250);
  if (!ada) throw new Error("Rincian produk ini belum tersedia.");
  return structuredClone(ada);
}

export const dataAgen = () => balas(agen);

export function putuskan(keputusan: Keputusan) {
  const [status, kegiatan] = {
    setuju: ["disetujui", "Perubahan disetujui"],
    tolak: ["ditolak", "Usulan ditolak"],
    batal: ["menunggu", "Keputusan dibatalkan"],
  }[keputusan] as [DataAgen["usulan"]["status"], string];
  agen = {
    usulan: { ...agen.usulan, status },
    catatan: [{ id: idBaru(), kegiatan, pelaku: "Anda", waktu: "baru saja" }, ...agen.catatan],
  };
  return balas(agen, 100);
}

export function tanya(pesan: string): Promise<JawabanAgen> {
  const detail = "/dashboard/produk/kaos-polos";
  let jawaban: JawabanAgen = {
    jawaban: "Prototipe ini belum terhubung ke Gemini. Di aplikasi, jawaban agen muncul di sini beserta data yang dipakai.",
  };
  if (/harga/i.test(pesan))
    jawaban = {
      jawaban: "Pada harga Rp110.000, perkiraan laba Kaos polos Rp5.000 per unit, dengan asumsi biaya lain tetap.",
      tautan: { label: "Buka simulasi harga", tujuan: detail },
    };
  else if (/marketplace|untung/i.test(pesan))
    jawaban = {
      jawaban: "Shopee paling untung, Rp4.420.000. Tokopedia menyusul dengan Rp1.860.000, sedangkan TikTok Shop rugi Rp1.000.000.",
      tautan: { label: "Lihat performa iklan", tujuan: "/dashboard/iklan" },
    };
  else if (/rugi/i.test(pesan))
    jawaban = {
      jawaban: "Kaos polos, rugi Rp1.000.000 dari 200 unit. Iklannya Rp31.000 per pesanan, padahal sisa sebelum iklan hanya Rp26.000.",
      tautan: { label: "Lihat Kaos polos", tujuan: detail },
    };
  return balas(jawaban, 900);
}

export const dataIntegrasi = () => balas(integrasi);

function ubahPlatform(id: IdPlatform, terhubung: boolean) {
  integrasi = {
    ...integrasi,
    platform: integrasi.platform.map((p) =>
      p.id === id ? { ...p, terhubung, sinkronTerakhir: terhubung ? "baru saja" : null } : p,
    ),
  };
}

export function hubungkan(id: IdPlatform) {
  ubahPlatform(id, true);
  return balas(integrasi, 1200);
}

export function putuskanPlatform(id: IdPlatform) {
  ubahPlatform(id, false);
  return balas(integrasi, 100);
}

export const sinkronkan = hubungkan;

export function pasangIklan(baru: KampanyeBaru) {
  const produk = integrasi.produk.find((p) => p.id === baru.produkId);
  const media = integrasi.platform.find((p) => p.id === baru.mediaId);
  if (!produk || !media?.terhubung) return Promise.reject(new Error("Pilih produk dan media yang sudah terhubung."));
  integrasi = {
    ...integrasi,
    kampanye: [
      { id: idBaru(), produk: produk.nama, media: media.nama, anggaranPerHari: baru.anggaranPerHari, hari: baru.hari, status: "ditinjau" },
      ...integrasi.kampanye,
    ],
  };
  return balas(integrasi, 300);
}

export function hentikanIklan(id: string) {
  integrasi = {
    ...integrasi,
    kampanye: integrasi.kampanye.map((k) => (k.id === id ? { ...k, status: "dihentikan" } : k)),
  };
  return balas(integrasi, 100);
}

export const dataImpor = () => balas(impor);

export async function unggahLaporan(berkas: File, marketplace: string) {
  await tunggu(1200);
  if (/\.csv$/i.test(berkas.name)) {
    const judulKolom = (await berkas.slice(0, 4096).text()).split(/\r?\n/)[0] ?? "";
    if (!/id pesanan/i.test(judulKolom))
      throw new Error("Kolom “ID Pesanan” tidak ditemukan. Pastikan kolom tersebut ada sebelum mengimpor ulang.");
  }
  impor = {
    ...impor,
    laporan: [{ id: idBaru(), berkas: berkas.name, marketplace, tanggal: "Baru saja", status: "selesai" }, ...impor.laporan],
  };
  return structuredClone(impor);
}

export function simpanHpp(hpp: number) {
  impor = { ...impor, produk: { ...impor.produk, hpp } };
  return balas(impor, 200);
}

export const dataProfil = () => balas(profil);

export function simpanProfil(baru: Profil) {
  profil = { ...profil, profil: baru };
  return balas(profil, 300);
}
