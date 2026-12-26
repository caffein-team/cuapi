"use client";

import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { gayaTabel } from "@/components/bersama/tabel";
import { NilaiLaba } from "@/components/bersama/nilai-laba";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { angka, persen, rupiah } from "@/lib/format";
import type { ProdukRingkas } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { JudulKartu } from "./kartu";

const fitur = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});
const bantu = createColumnHelper<typeof fitur, ProdukRingkas>();

const kolom = bantu.columns([
  bantu.accessor("nama", {
    header: "Produk",
    sortFn: "alphanumeric",
    sortDescFirst: false,
    cell: ({ row }) =>
      row.original.adaDetail ? (
        <Link
          href={`/dashboard/produk/${row.original.id}`}
          className="-my-3 inline-flex min-h-11 items-center gap-1 text-primary underline hover:text-foreground"
        >
          {row.original.nama}
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </Link>
      ) : (
        row.original.nama
      ),
  }),
  bantu.accessor("laba", { header: "Laba", sortDescFirst: false, cell: (c) => <NilaiLaba nilai={c.getValue()} className="font-semibold" /> }),
  bantu.accessor("margin", {
    header: "Margin",
    sortDescFirst: false,
    cell: (c) => <span className={c.getValue() < 0 ? "text-destructive" : undefined}>{persen(c.getValue())}</span>,
  }),
  bantu.accessor("omzet", { header: "Omzet", sortDescFirst: false, cell: (c) => rupiah(c.getValue()) }),
  bantu.accessor("iklan", { header: "Iklan", sortDescFirst: false, cell: (c) => rupiah(c.getValue()) }),
  bantu.accessor("terjual", { header: "Terjual", sortDescFirst: false, cell: (c) => angka(c.getValue()) }),
]);

const LEBAR = ["24%", "21%", "12%", "17%", "16%", "10%"];
const g = gayaTabel.lebar;

export function TabelProduk({ data }: { data: ProdukRingkas[] }) {
  const idUrut = useId();
  const [urutan, setUrutan] = useState<SortingState>([{ id: "laba", desc: false }]);
  const tabel = useTable({
    features: fitur,
    columns: kolom,
    data,
    state: { sorting: urutan },
    onSortingChange: setUrutan,
    enableSortingRemoval: false,
  });
  const judulKolom = tabel.getHeaderGroups()[0].headers;

  return (
    <div className={cn("flex flex-col gap-4", g.wadah)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <JudulKartu judul="Performa produk" keterangan="Urutkan untuk melihat produk yang perlu dicek." />
        <div className="flex w-full items-center gap-2 @2xl/tabel:hidden">
          <Label htmlFor={idUrut} className="shrink-0">Urutkan</Label>
          <NativeSelect id={idUrut} value={urutan[0].id} onChange={(e) => setUrutan([{ id: e.target.value, desc: false }])}>
            {judulKolom.map((h) => (
              <NativeSelectOption key={h.id} value={h.column.id}>
                {String(h.column.columnDef.header)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      <table role="table" aria-label="Performa produk" className={cn("w-full table-fixed border-collapse", g.tabel)}>
        <thead role="rowgroup" className="@max-2xl/tabel:hidden">
          <tr role="row" className="border-b">
            {judulKolom.map((h, i) => {
              const arah = h.column.getIsSorted();
              const Panah = arah === "desc" ? ArrowDown : ArrowUp;
              return (
                <th
                  key={h.id}
                  role="columnheader"
                  scope="col"
                  style={{ width: LEBAR[i] }}
                  aria-sort={arah ? (arah === "desc" ? "descending" : "ascending") : "none"}
                  className={cn("px-1.5", i ? "text-right" : "text-left")}
                >
                  <button
                    type="button"
                    onClick={h.column.getToggleSortingHandler()}
                    className={cn(
                      "inline-flex min-h-11 min-w-11 items-center gap-1 text-sm font-semibold hover:text-foreground",
                      i > 0 && "flex-row-reverse",
                      arah ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <tabel.FlexRender header={h} />
                    {arah && <Panah aria-hidden="true" className="size-3.5" />}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup" className={g.badan}>
          {tabel.getRowModel().rows.map((baris) => (
            <tr key={baris.id} role="row" className={cn("border-b last:border-b-0", g.baris)}>
              {baris.getAllCells().map((sel, i) =>
                i === 0 ? (
                  <th key={sel.id} role="rowheader" scope="row" className={cn("h-13 px-1.5 text-left font-semibold", g.pertama)}>
                    <tabel.FlexRender cell={sel} />
                  </th>
                ) : (
                  <td key={sel.id} role="cell" data-label={String(sel.column.columnDef.header)} className={cn("h-13 px-1.5 text-right", g.sel)}>
                    <tabel.FlexRender cell={sel} />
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
