import type { Paket } from "@/lib/tipe";

/** Salinan statis paket backend, dipakai sebagai fallback saat API belum/tidak dapat dihubungi. */
export const PAKET_BAWAAN: Paket[] = [
  {
    id: "free",
    name: "Gratis",
    tagline: "Untuk mencoba alur kerja Cuapi dengan satu akun.",
    priceMonthly: 0,
    priceYearly: 0,
    limits: { accounts: 1, staff: 1, aiMessages: 20 },
    features: ["1 akun iklan", "1 anggota tim", "Dashboard metrik 3 platform", "20 pesan agen AI per bulan", "Laporan performa mingguan"],
  },
  {
    id: "professional",
    name: "Profesional",
    tagline: "Untuk tim media buying yang mengelola banyak akun iklan.",
    priceMonthly: 299_000,
    priceYearly: 2_990_000,
    popular: true,
    limits: { accounts: 10, staff: 5, aiMessages: 500 },
    features: [
      "Sampai 10 akun iklan (Meta, Google, TikTok)",
      "Sampai 5 anggota tim dengan peran & izin kustom",
      "500 pesan agen AI per bulan",
      "Laporan performa tanpa batas + ekspor Markdown",
      "Persetujuan aksi agen (human-in-the-loop)",
      "Sinkronisasi data harian",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "Untuk agensi dan perusahaan dengan banyak brand.",
    priceMonthly: 1_299_000,
    priceYearly: 12_990_000,
    limits: { accounts: 50, staff: 25, aiMessages: 5000 },
    features: [
      "Sampai 50 akun iklan",
      "Sampai 25 anggota tim",
      "5.000 pesan agen AI per bulan",
      "Koneksi API live dengan prioritas sinkronisasi",
      "Pendampingan onboarding & migrasi data",
      "Dukungan prioritas",
    ],
  },
];

export const LABEL_PAKET: Record<string, string> = {
  free: "Gratis",
  professional: "Profesional",
  enterprise: "Enterprise",
};

export function tautanDaftarPaket(id: string, siklus: "monthly" | "yearly"): string {
  if (id === "professional" || id === "enterprise") {
    return `/daftar?paket=${id}&siklus=${siklus === "yearly" ? "tahunan" : "bulanan"}`;
  }
  return "/daftar";
}
