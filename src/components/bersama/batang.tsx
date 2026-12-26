import type { ReactNode } from "react";
import { rupiah, rupiahLaba } from "@/lib/format";
import { cn } from "@/lib/utils";

function Batang({ nama, teks, rugi, kiri, lebar, garis, kaki }: {
  nama: string;
  teks: string;
  rugi: boolean;
  kiri: number;
  lebar: number;
  garis: number;
  kaki?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between gap-3">
        <span className="font-medium">{nama}</span>
        <span className={cn("font-medium whitespace-nowrap", rugi ? "text-destructive" : "text-primary")}>{teks}</span>
      </div>
      <div aria-hidden="true" className="relative h-6.5">
        <div className="absolute inset-x-0 top-1 h-4.5 rounded bg-muted" />
        <div
          className={cn("absolute top-1 h-4.5 rounded", rugi ? "bg-destructive" : "bg-primary")}
          style={{ left: `${kiri}%`, width: `${lebar}%` }}
        />
        <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `calc(${garis}% - 1px)` }} />
      </div>
      {kaki && <p className="text-[13px] leading-[18px] text-muted-foreground">{kaki}</p>}
    </div>
  );
}

/** Batang laba di kanan garis nol, rugi di kirinya. */
export function BatangLaba({ data }: { data: { nama: string; laba: number }[] }) {
  const min = Math.min(0, ...data.map((d) => d.laba));
  const rentang = Math.max(0, ...data.map((d) => d.laba)) - min || 1;
  const letak = (n: number) => ((n - min) / rentang) * 100;
  return data.map((d) => (
    <Batang
      key={d.nama}
      nama={d.nama}
      teks={rupiahLaba(d.laba)}
      rugi={d.laba < 0}
      kiri={letak(Math.min(0, d.laba))}
      lebar={(Math.abs(d.laba) / rentang) * 100}
      garis={letak(0)}
    />
  ));
}

/** Garis menandai sisa per unit sebelum iklan. Batang yang melewatinya berarti rugi. */
export function BatasIklan({ data }: { data: { nama: string; iklanPerPesanan: number; sisaPerUnit: number }[] }) {
  const maks = Math.max(...data.flatMap((d) => [d.iklanPerPesanan, d.sisaPerUnit])) * 1.1;
  return data.map((d) => (
    <Batang
      key={d.nama}
      nama={d.nama}
      teks={rupiah(d.iklanPerPesanan)}
      rugi={d.iklanPerPesanan > d.sisaPerUnit}
      kiri={0}
      lebar={(d.iklanPerPesanan / maks) * 100}
      garis={(d.sisaPerUnit / maks) * 100}
      kaki={`Sisa sebelum iklan ${rupiah(d.sisaPerUnit)}`}
    />
  ));
}
