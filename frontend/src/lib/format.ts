const angkaId = new Intl.NumberFormat("id-ID");

export const angka = (n: number) => angkaId.format(n);

/** Rp1.500.000, atau −Rp1.500.000 untuk nilai minus. */
export const rupiah = (n: number) => `${n < 0 ? "−" : ""}Rp${angka(Math.abs(n))}`;

/** Laba apa adanya, rugi ditulis "Rugi (Rp1.000.000)" supaya tidak bergantung pada warna. */
export const rupiahLaba = (n: number) => (n < 0 ? `Rugi (Rp${angka(-n)})` : rupiah(n));

export const persen = (n: number, desimal = 1) =>
  `${n < 0 ? "−" : ""}${Math.abs(n).toFixed(desimal).replace(".", ",")}%`;

export const kali = (n: number) => `${n.toFixed(2).replace(".", ",")}x`;

export const juta = (n: number) => `${String(Math.round(n / 10_000) / 100).replace(".", ",")} jt`;

/** Angka rupiah ringkas untuk sumbu grafik & kartu kecil: Rp275,4 jt, Rp1,2 M, Rp850 rb. */
export function rupiahRingkas(n: number): string {
  const abs = Math.abs(n);
  const tanda = n < 0 ? "−" : "";
  const potong = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");
  if (abs >= 1_000_000_000) return `${tanda}Rp${potong(abs / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `${tanda}Rp${potong(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${tanda}Rp${potong(abs / 1_000)} rb`;
  return rupiah(n);
}

/** Membaca "55.000", "Rp55.000", atau "55000". Hasilnya 0 kalau bukan bilangan bulat. */
export function bacaRupiah(teks: string) {
  const bersih = teks.replace(/^\s*rp\s*/i, "").replace(/\./g, "").trim();
  return /^\d+$/.test(bersih) ? Number(bersih) : 0;
}

const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_PANJANG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** "2026-12-27" -> "27 Des 2026" (atau "27 Des" kalau tahun disembunyikan). */
export function tanggalPendek(iso: string, denganTahun = true): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dasar = `${d} ${BULAN_PENDEK[m - 1] ?? m}`;
  return denganTahun ? `${dasar} ${y}` : dasar;
}

/** "2026-12-27" -> "27 Desember 2026". */
export function tanggalPanjang(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${BULAN_PANJANG[m - 1] ?? m} ${y}`;
}

/** Rentang tanggal: "1 Des – 30 Des 2026" (tahun hanya ditulis sekali bila sama). */
export function rentangTanggal(from: string, to: string): string {
  if (!from || !to) return "";
  if (from === to) return tanggalPendek(from);
  const samaTahun = from.slice(0, 4) === to.slice(0, 4);
  return `${tanggalPendek(from, !samaTahun)} – ${tanggalPendek(to)}`;
}

/** ISO timestamp -> "27 Des 2026, 10.15 WIB". */
export function waktu(iso: string | null | undefined, denganWaktu = true): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    const opsi: Intl.DateTimeFormatOptions = denganWaktu
      ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }
      : { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" };
    const teks = new Intl.DateTimeFormat("id-ID", opsi).format(d);
    return denganWaktu ? `${teks.replace(".", ":")} WIB` : teks;
  } catch {
    return iso;
  }
}

export function waktuRelatif(iso: string | null | undefined): string {
  if (!iso) return "Belum pernah";
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return iso;
  const selisih = Math.round((Date.now() - d) / 1000);
  if (selisih < 60) return "Baru saja";
  if (selisih < 3600) return `${Math.floor(selisih / 60)} menit lalu`;
  if (selisih < 86_400) return `${Math.floor(selisih / 3600)} jam lalu`;
  if (selisih < 7 * 86_400) return `${Math.floor(selisih / 86_400)} hari lalu`;
  return waktu(iso, false);
}

export const labelPlatform: Record<string, string> = { meta: "Meta Ads", google: "Google Ads", tiktok: "TikTok Ads" };

export function labelStatusKampanye(status: string): string {
  if (status === "ACTIVE") return "Aktif";
  if (status === "PAUSED") return "Dijeda";
  if (status === "ENDED") return "Berakhir";
  return status;
}

export function labelStatusUsulan(status: string): string {
  const map: Record<string, string> = {
    pending: "Menunggu",
    approved: "Disetujui",
    rejected: "Ditolak",
    failed: "Gagal",
  };
  return map[status] ?? status;
}

/** "+12,5%" / "−3,1%" / "—" untuk nilai persen perubahan yang bisa null. */
export function persenPerubahan(v: number | null | undefined, desimal = 1): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(desimal).replace(".", ",")}%`;
}
