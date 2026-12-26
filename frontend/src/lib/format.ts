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

/** Membaca "55.000", "Rp55.000", atau "55000". Hasilnya 0 kalau bukan bilangan bulat. */
export function bacaRupiah(teks: string) {
  const bersih = teks.replace(/^\s*rp\s*/i, "").replace(/\./g, "").trim();
  return /^\d+$/.test(bersih) ? Number(bersih) : 0;
}
