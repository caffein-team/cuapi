/**
 * Bentuk data antara frontend dan backend Express.
 * Semua nilai uang memakai rupiah utuh (Rp5.280.000 = 5280000).
 */

export type Ringkasan = {
  periode: string;
  labaBersih: number;
  omzet: number;
  biayaProduk: number;
  biayaIklan: number;
  unitTerjual: number;
  produk: ProdukRingkas[];
  marketplace: { nama: string; laba: number }[];
  omzetHarian: TitikOmzet[];
  omzetMingguan: TitikOmzet[];
  tindakan: Tindakan[];
};

export type TitikOmzet = { label: string; omzet: number };

export type ProdukRingkas = {
  id: string;
  nama: string;
  laba: number;
  /** Persen dari omzet. */
  margin: number;
  omzet: number;
  iklan: number;
  terjual: number;
  /** Rincian biaya per unit sudah tersedia di GET /produk/:id. */
  adaDetail: boolean;
};

export type Tindakan = {
  id: string;
  jenis: "rugi" | "usulan" | "integrasi";
  judul: string;
  keterangan: string;
  tujuan: string;
};

export type PerformaIklan = {
  biaya: number;
  omzet: number;
  pesanan: number;
  tayangan: number;
  klik: number;
  batasAman: { produk: string; iklanPerPesanan: number; sisaPerUnit: number }[];
  mingguan: { label: string; iklan: number; laba: number }[];
  marketplace: {
    nama: string;
    tayangan: number;
    klik: number;
    biaya: number;
    pesanan: number;
    omzet: number;
    laba: number;
  }[];
};

export type DetailProduk = {
  id: string;
  nama: string;
  sku: string;
  harga: number;
  hpp: number;
  biayaMarketplace: number;
  kemasan: number;
  iklanPerPesanan: number;
  marketplace: { nama: string; pesanan: number; iklanPerPesanan: number; omzet: number; laba: number }[];
};

export type StatusUsulan = "menunggu" | "disetujui" | "ditolak";

export type Usulan = {
  id: string;
  judul: string;
  tempat: string;
  anggaranLama: number;
  anggaranBaru: number;
  alasan: string;
  risiko: string;
  status: StatusUsulan;
};

export type Catatan = { id: string; kegiatan: string; pelaku: string; waktu: string };

export type DataAgen = { usulan: Usulan; catatan: Catatan[] };

export type Keputusan = "setuju" | "tolak" | "batal";

export type JawabanAgen = { jawaban: string; tautan?: { label: string; tujuan: string } };

export type IdPlatform = "shopee" | "tokopedia" | "tiktok" | "google" | "meta" | "tiktokads";

export type Platform = {
  id: IdPlatform;
  nama: string;
  singkatan: string;
  jenis: "marketplace" | "media";
  isi: string;
  terhubung: boolean;
  sinkronTerakhir: string | null;
};

export type ProdukIklan = { id: string; nama: string; sisaPerUnit: number; iklanPerPesanan: number };

export type Kampanye = {
  id: string;
  produk: string;
  media: string;
  anggaranPerHari: number;
  hari: number;
  status: "ditinjau" | "dihentikan";
};

export type KampanyeBaru = { produkId: string; mediaId: IdPlatform; anggaranPerHari: number; hari: number };

export type DataIntegrasi = { platform: Platform[]; produk: ProdukIklan[]; kampanye: Kampanye[] };

export type Laporan = {
  id: string;
  berkas: string;
  marketplace: string;
  tanggal: string | null;
  status: "selesai" | "menunggu";
};

export type DataImpor = { laporan: Laporan[]; produk: { id: string; nama: string; hpp: number } };

export type Profil = { nama: string; toko: string; email: string; whatsapp: string };

export type DataProfil = {
  profil: Profil;
  marketplace: { nama: string; sumber: string; terakhir: string | null; terhubung: boolean }[];
};
