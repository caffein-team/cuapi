export type OpsiPeriode = "7" | "30" | "90" | "bulan-ini";

export const OPSI_PERIODE: { nilai: OpsiPeriode; label: string }[] = [
  { nilai: "7", label: "7 hari" },
  { nilai: "30", label: "30 hari" },
  { nilai: "90", label: "90 hari" },
  { nilai: "bulan-ini", label: "Bulan ini" },
];

const formatterJakarta = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Tanggal hari ini menurut Asia/Jakarta, dengan offset hari opsional. */
export function tanggalJakarta(offsetHari = 0): string {
  return formatterJakarta.format(new Date(Date.now() + offsetHari * 86_400_000));
}

export function geserTanggal(iso: string, hari: number): string {
  const d = new Date(`${iso}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

/** Menghitung rentang tanggal (YYYY-MM-DD, zona Asia/Jakarta) untuk pilihan periode. */
export function hitungPeriode(opsi: OpsiPeriode): { from: string; to: string } {
  const hariIni = tanggalJakarta();
  if (opsi === "bulan-ini") return { from: `${hariIni.slice(0, 8)}01`, to: hariIni };
  const jumlahHari = Number(opsi);
  return { from: geserTanggal(hariIni, -(jumlahHari - 1)), to: hariIni };
}
