import { Calendar } from "lucide-react";
import type { ReactNode } from "react";

export function Halaman({ judul, keterangan, periode, aksi, children }: {
  judul: string;
  keterangan: string;
  induk?: { nama: string; tujuan: string };
  periode?: string;
  aksi?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="flex flex-col gap-3 @2xl/dashboard:flex-row @2xl/dashboard:items-start @2xl/dashboard:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight wrap-anywhere">{judul}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{keterangan}</p>
          {periode && <p className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground"><Calendar className="size-3.5" />{periode}</p>}
        </div>
        {aksi && <div className="flex flex-wrap items-center gap-2 @2xl/dashboard:max-w-[48%] @2xl/dashboard:shrink-0 @2xl/dashboard:justify-end">{aksi}</div>}
      </header>
      {children}
    </>
  );
}
