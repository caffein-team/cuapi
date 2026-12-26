import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Kolom<T> = {
  judul: string;
  isi: (baris: T) => ReactNode;
  kanan?: boolean;
  lebar?: string;
};

/** Tabel berubah menjadi daftar bertumpuk saat wadahnya lebih sempit dari batas ini. */
const TUMPUK = {
  sempit: {
    wadah: "@container/tabel",
    tabel: "@max-md/tabel:block",
    kepala: "@max-md/tabel:sr-only",
    badan: "@max-md/tabel:block",
    baris: "@max-md/tabel:block @max-md/tabel:py-3",
    sel: "@max-md/tabel:flex @max-md/tabel:h-auto @max-md/tabel:justify-between @max-md/tabel:gap-3 @max-md/tabel:px-0 @max-md/tabel:py-1 @max-md/tabel:text-right @max-md/tabel:before:font-normal @max-md/tabel:before:text-[13px] @max-md/tabel:before:text-muted-foreground @max-md/tabel:before:content-[attr(data-label)]",
    pertama: "@max-md/tabel:block @max-md/tabel:h-auto @max-md/tabel:px-0 @max-md/tabel:py-1",
  },
  lebar: {
    wadah: "@container/tabel",
    tabel: "@max-2xl/tabel:block",
    kepala: "@max-2xl/tabel:sr-only",
    badan: "@max-2xl/tabel:block",
    baris: "@max-2xl/tabel:block @max-2xl/tabel:py-3",
    sel: "@max-2xl/tabel:flex @max-2xl/tabel:h-auto @max-2xl/tabel:justify-between @max-2xl/tabel:gap-3 @max-2xl/tabel:px-0 @max-2xl/tabel:py-1 @max-2xl/tabel:text-right @max-2xl/tabel:before:font-normal @max-2xl/tabel:before:text-[13px] @max-2xl/tabel:before:text-muted-foreground @max-2xl/tabel:before:content-[attr(data-label)]",
    pertama: "@max-2xl/tabel:block @max-2xl/tabel:h-auto @max-2xl/tabel:px-0 @max-2xl/tabel:py-1",
  },
};

export const gayaTabel = TUMPUK;

export function Tabel<T>({
  label,
  kolom,
  baris,
  kunci,
  tumpuk = "sempit",
}: {
  label: string;
  kolom: Kolom<T>[];
  baris: T[];
  kunci: (baris: T) => string;
  tumpuk?: keyof typeof TUMPUK;
}) {
  const g = TUMPUK[tumpuk];
  // role ditulis eksplisit karena display: block menghapus makna tabel di sebagian browser.
  return (
    <div className={g.wadah}>
      <table role="table" aria-label={label} className={cn("w-full table-fixed border-collapse text-[15px]", g.tabel)}>
        <thead role="rowgroup" className={g.kepala}>
          <tr role="row" className="border-b">
            {kolom.map((k) => (
              <th
                key={k.judul}
                role="columnheader"
                scope="col"
                style={{ width: k.lebar }}
                className={cn("h-11 px-1.5 py-1 text-sm font-medium text-muted-foreground", k.kanan ? "text-right" : "text-left")}
              >
                {k.judul}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className={g.badan}>
          {baris.map((b) => (
            <tr key={kunci(b)} role="row" className={cn("border-b last:border-b-0", g.baris)}>
              {kolom.map((k, i) =>
                i === 0 ? (
                  <th key={k.judul} role="rowheader" scope="row" className={cn("h-13 px-1.5 text-left font-semibold", g.pertama)}>
                    {k.isi(b)}
                  </th>
                ) : (
                  <td
                    key={k.judul}
                    role="cell"
                    data-label={k.judul}
                    className={cn("h-13 px-1.5", k.kanan ? "text-right" : "text-left", g.sel)}
                  >
                    {k.isi(b)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
