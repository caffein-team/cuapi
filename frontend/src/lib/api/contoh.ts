import type { DataAgen, DataImpor, DataIntegrasi, DataProfil, DetailProduk, PerformaIklan, Ringkasan } from "@/lib/tipe";

/** Data contoh. Angkanya buatan, tetapi jumlahnya saling cocok di semua halaman. */

const HARIAN = [
  2.1, 2.3, 2.2, 2.5, 2.9, 3.2, 2.8, 2.4, 2.5, 2.6, 2.7, 3.1, 3.6, 3.1, 2.6, 2.8, 2.7, 3.0, 3.5, 4.0, 3.4, 2.8, 2.7,
  2.9, 3.1, 3.4, 3.9, 3.2,
];

export const contohRingkasan: Ringkasan = {
  periode: "1–28 Juni 2026",
  labaBersih: 5_280_000,
  omzet: 82_000_000,
  biayaProduk: 59_520_000,
  biayaIklan: 17_200_000,
  unitTerjual: 820,
  produk: [
    { id: "kaos-polos", nama: "Kaos polos", laba: -1_000_000, margin: -5, omzet: 20_000_000, iklan: 6_200_000, terjual: 200, adaDetail: true },
    { id: "botol-minum", nama: "Botol minum", laba: 2_800_000, margin: 10, omzet: 28_000_000, iklan: 5_000_000, terjual: 280, adaDetail: false },
    { id: "tote-bag", nama: "Tote bag", laba: 3_480_000, margin: 10.2, omzet: 34_000_000, iklan: 6_000_000, terjual: 340, adaDetail: false },
  ],
  marketplace: [
    { nama: "Shopee", laba: 4_420_000 },
    { nama: "Tokopedia", laba: 1_860_000 },
    { nama: "TikTok Shop", laba: -1_000_000 },
  ],
  omzetHarian: HARIAN.map((nilai, i) => ({ label: `${i + 1} Jun`, omzet: Math.round(nilai * 1_000_000) })),
  omzetMingguan: [
    { label: "1–7 Jun", omzet: 18_000_000 },
    { label: "8–14 Jun", omzet: 20_000_000 },
    { label: "15–21 Jun", omzet: 22_000_000 },
    { label: "22–28 Jun", omzet: 22_000_000 },
  ],
  tindakan: [
    { id: "t1", jenis: "rugi", judul: "Kaos polos rugi Rp1.000.000", keterangan: "200 unit terjual, iklannya melebihi sisa per unit", tujuan: "/dashboard/produk/kaos-polos" },
    { id: "t2", jenis: "usulan", judul: "Usulan anggaran menunggu keputusan Anda", keterangan: "TikTok Shop, dari Rp2.460.000 menjadi Rp1.800.000", tujuan: "/dashboard/agen" },
    { id: "t3", jenis: "integrasi", judul: "TikTok Shop belum terhubung", keterangan: "Hubungkan supaya data iklannya masuk otomatis", tujuan: "/dashboard/integrasi" },
  ],
};

export const contohIklan: PerformaIklan = {
  biaya: 17_200_000,
  omzet: 82_000_000,
  pesanan: 820,
  tayangan: 1_158_000,
  klik: 27_000,
  batasAman: [
    { produk: "Kaos polos", iklanPerPesanan: 31_000, sisaPerUnit: 26_000 },
    { produk: "Botol minum", iklanPerPesanan: 17_857, sisaPerUnit: 27_857 },
    { produk: "Tote bag", iklanPerPesanan: 17_647, sisaPerUnit: 27_882 },
  ],
  mingguan: [
    { label: "1–7 Jun", iklan: 3_900_000, laba: 1_100_000 },
    { label: "8–14 Jun", iklan: 4_200_000, laba: 1_340_000 },
    { label: "15–21 Jun", iklan: 4_700_000, laba: 1_260_000 },
    { label: "22–28 Jun", iklan: 4_400_000, laba: 1_580_000 },
  ],
  marketplace: [
    { nama: "TikTok Shop", tayangan: 500_000, klik: 9_500, biaya: 5_600_000, pesanan: 200, omzet: 20_000_000, laba: -1_000_000 },
    { nama: "Tokopedia", tayangan: 210_000, klik: 6_300, biaya: 4_200_000, pesanan: 220, omzet: 22_000_000, laba: 1_860_000 },
    { nama: "Shopee", tayangan: 448_000, klik: 11_200, biaya: 7_400_000, pesanan: 400, omzet: 40_000_000, laba: 4_420_000 },
  ],
};

export const contohProduk: DetailProduk[] = [
  {
    id: "kaos-polos",
    nama: "Kaos polos",
    sku: "KP-001",
    harga: 100_000,
    hpp: 55_000,
    biayaMarketplace: 10_000,
    kemasan: 9_000,
    iklanPerPesanan: 31_000,
    marketplace: [
      { nama: "Shopee", pesanan: 80, iklanPerPesanan: 28_000, omzet: 8_000_000, laba: -160_000 },
      { nama: "Tokopedia", pesanan: 60, iklanPerPesanan: 25_000, omzet: 6_000_000, laba: 60_000 },
      { nama: "TikTok Shop", pesanan: 60, iklanPerPesanan: 41_000, omzet: 6_000_000, laba: -900_000 },
    ],
  },
];

export const contohAgen: DataAgen = {
  usulan: {
    id: "US-001",
    judul: "Kurangi anggaran iklan Kaos polos",
    tempat: "TikTok Shop",
    anggaranLama: 2_460_000,
    anggaranBaru: 1_800_000,
    alasan: "Biaya iklan TikTok Shop Rp41.000 per pesanan, lebih tinggi dari sisa Rp26.000 setelah biaya noniklan.",
    risiko: "Jangkauan dan jumlah pesanan bisa turun. Pantau laba dan volume penjualan selama 7 hari.",
    status: "menunggu",
  },
  catatan: [
    { id: "c2", kegiatan: "Usulan dibuat", pelaku: "Agen Cuapi", waktu: "28 Jun 2026 · 10.15" },
    { id: "c1", kegiatan: "Analisis biaya iklan selesai", pelaku: "Agen Cuapi", waktu: "28 Jun 2026 · 10.12" },
  ],
};

const SINKRON = "28 Jun 2026, 10.12";

export const contohIntegrasi: DataIntegrasi = {
  platform: [
    { id: "shopee", nama: "Shopee", singkatan: "S", jenis: "marketplace", isi: "Belum terhubung", terhubung: true, sinkronTerakhir: SINKRON },
    { id: "tokopedia", nama: "Tokopedia", singkatan: "T", jenis: "marketplace", isi: "Belum terhubung", terhubung: true, sinkronTerakhir: SINKRON },
    { id: "tiktok", nama: "TikTok Shop", singkatan: "TS", jenis: "marketplace", isi: "Belum terhubung", terhubung: false, sinkronTerakhir: null },
    { id: "google", nama: "Google Ads", singkatan: "G", jenis: "media", isi: "Pencarian dan YouTube", terhubung: false, sinkronTerakhir: null },
    { id: "meta", nama: "Meta Ads", singkatan: "M", jenis: "media", isi: "Facebook dan Instagram", terhubung: true, sinkronTerakhir: SINKRON },
    { id: "tiktokads", nama: "TikTok Ads", singkatan: "TA", jenis: "media", isi: "Video di TikTok", terhubung: false, sinkronTerakhir: null },
  ],
  produk: [
    { id: "tote-bag", nama: "Tote bag", sisaPerUnit: 27_882, iklanPerPesanan: 17_647 },
    { id: "botol-minum", nama: "Botol minum", sisaPerUnit: 27_857, iklanPerPesanan: 17_857 },
    { id: "kaos-polos", nama: "Kaos polos", sisaPerUnit: 26_000, iklanPerPesanan: 31_000 },
  ],
  kampanye: [],
};

export const contohImpor: DataImpor = {
  laporan: [
    { id: "l1", berkas: "Penjualan Juni.csv", marketplace: "Shopee", tanggal: "28 Jun 2026", status: "selesai" },
    { id: "l2", berkas: "Iklan Juni.xlsx", marketplace: "Tokopedia", tanggal: "28 Jun 2026", status: "selesai" },
    { id: "l3", berkas: "Iklan Juli.csv", marketplace: "TikTok Shop", tanggal: null, status: "menunggu" },
  ],
  produk: { id: "kaos-polos", nama: "Kaos polos", hpp: 55_000 },
};

export const contohProfil: DataProfil = {
  profil: { nama: "", toko: "Toko Online", email: "", whatsapp: "" },
  marketplace: [
    { nama: "Shopee", sumber: "Sinkron otomatis", terakhir: "28 Jun 2026", terhubung: true },
    { nama: "Tokopedia", sumber: "Sinkron otomatis", terakhir: "28 Jun 2026", terhubung: true },
    { nama: "TikTok Shop", sumber: "Belum ada", terakhir: null, terhubung: false },
  ],
};
