import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { rupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Pengeluaran = { nama: string; nilai: number; warna: "biaya" | "iklan" };

const LATAR = { omzet: "bg-omzet", biaya: "bg-biaya", iklan: "bg-iklan", untung: "bg-primary", rugi: "bg-destructive" };

/** Membandingkan uang masuk dan uang keluar. Sisa hijau berarti untung, kekurangan merah berarti rugi. */
export function UntungRugi({
  judul,
  keterangan,
  labelMasuk,
  labelKeluar,
  masuk,
  pengeluaran,
  skala,
}: {
  judul: ReactNode;
  keterangan: ReactNode;
  labelMasuk: string;
  labelKeluar: string;
  masuk: number;
  pengeluaran: Pengeluaran[];
  /** Nilai yang memenuhi seluruh lebar batang. Bawaannya nilai terbesar. */
  skala?: number;
}) {
  const keluar = pengeluaran.reduce((jumlah, p) => jumlah + p.nilai, 0);
  const hasil = masuk - keluar;
  const lebar = (n: number) => `${(n / (skala ?? Math.max(masuk, keluar))) * 100}%`;
  const status =
    hasil > 0
      ? { nama: "Untung", Ikon: TrendingUp, gaya: "bg-accent text-primary" }
      : hasil < 0
        ? { nama: "Rugi", Ikon: TrendingDown, gaya: "bg-rugi-lembut text-destructive" }
        : { nama: "Impas", Ikon: Minus, gaya: "bg-muted text-foreground" };

  const batang = (label: string, nilai: number, isi: { warna: keyof typeof LATAR; nilai: number }[]) => (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="font-semibold">{rupiah(nilai)}</span>
      </div>
      <div aria-hidden="true" className="flex h-9 overflow-hidden rounded-md bg-muted">
        {isi
          .filter((s) => s.nilai > 0)
          .map((s, i) => (
            <span key={i} style={{ width: lebar(s.nilai) }} className={cn("shrink-0 not-first:border-l-2 not-first:border-card", LATAR[s.warna])} />
          ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[17px] leading-6 font-semibold">{judul}</h2>
          <p className="text-muted-foreground">{keterangan}</p>
        </div>
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 font-bold", status.gaya)}>
          <status.Ikon aria-hidden="true" className="size-4" />
          {status.nama}
        </span>
      </div>
      {batang(labelMasuk, masuk, [
        { warna: "omzet", nilai: masuk },
        { warna: "rugi", nilai: -hasil },
      ])}
      {batang(labelKeluar, keluar, [
        ...(["biaya", "iklan"] as const).map((warna) => ({
          warna,
          nilai: pengeluaran.filter((p) => p.warna === warna).reduce((jumlah, p) => jumlah + p.nilai, 0),
        })),
        { warna: "untung", nilai: hasil },
      ])}
      <ul>
        {pengeluaran.map((p) => (
          <li key={p.nama} className="flex items-center gap-2.5 border-t py-2 font-medium">
            <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-[3px]", LATAR[p.warna])} />
            <span className="flex-1">{p.nama}</span>
            <span className="font-semibold whitespace-nowrap">{rupiah(p.nilai)}</span>
          </li>
        ))}
        <li
          className={cn(
            "flex items-center gap-2.5 border-t py-2 font-bold",
            hasil > 0 ? "text-primary" : hasil < 0 ? "text-destructive" : "text-foreground",
          )}
        >
          <span aria-hidden="true" className="size-3 shrink-0 rounded-[3px] bg-current" />
          <span className="flex-1">{hasil > 0 ? "Sisa jadi untung" : hasil < 0 ? "Kurang, jadi rugi" : "Tidak untung, tidak rugi"}</span>
          <span className="whitespace-nowrap">{rupiah(Math.abs(hasil))}</span>
        </li>
      </ul>
    </div>
  );
}
