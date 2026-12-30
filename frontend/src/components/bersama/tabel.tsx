"use client";

import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
  type RowData,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectItem } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const features = tableFeatures({
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  rowPaginationFeature,
  sortFns: { text: sortFn_text },
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

export type Kolom<T> = {
  judul: string;
  isi: (baris: T) => ReactNode;
  nilai?: (baris: T) => string | number;
  kanan?: boolean;
  tersembunyi?: boolean;
  lebarMinimum?: number;
};

type Filter<T> = { label: string; nilai: (baris: T) => string };
type Hapus<T> = {
  izin?: (baris: T) => boolean;
  pesan: string;
  jalankan: (baris: T) => Promise<unknown>;
  segarkan: () => void;
};
type Props<T> = {
  label: string;
  kolom: Kolom<T>[];
  baris: T[];
  kunci: (baris: T) => string;
  cari?: (baris: T) => string;
  filter?: Filter<T>[];
  hapus?: Hapus<T>;
  ringkasan?: (hasil: T[], dipilih: T[]) => ReactNode;
  ringkas?: boolean;
  kunciKolomPertama?: boolean;
};

const tanpaFilter: never[] = [];

export function DataTable<T extends RowData>({
  label,
  kolom,
  baris,
  kunci,
  cari,
  filter = tanpaFilter,
  hapus,
  ringkasan,
  ringkas,
  kunciKolomPertama,
}: Props<T>) {
  const [teks, setTeks] = useState("");
  const [pilihan, setPilihan] = useState<Record<string, string>>({});
  const [konfirmasi, setKonfirmasi] = useState<T[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const wadah = useRef<HTMLElement>(null);
  const [lebar, setLebar] = useState(0);
  const [manual, setManual] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setLebar(entry.contentRect.width));
    if (wadah.current) observer.observe(wadah.current);
    return () => observer.disconnect();
  }, []);
  // Pada ponsel, baris bertumpuk sehingga kolom tambahan tetap muat.
  const columnVisibility = useMemo(
    () =>
      Object.fromEntries(
        kolom.map((k) => [k.judul, manual[k.judul] ?? (!k.tersembunyi && (lebar < 576 || lebar >= (k.lebarMinimum ?? 0)))]),
      ),
    [kolom, manual, lebar],
  );
  const seleksi = Boolean(hapus || ringkasan);
  const nama = (b: T) => String(kolom[0].nilai?.(b) ?? kunci(b));
  const data = useMemo(() => {
    const kata = teks.trim().toLowerCase();
    if (!kata && !Object.values(pilihan).some(Boolean)) return baris;
    return baris.filter(
      (b) =>
        filter.every((f) => !pilihan[f.label] || f.nilai(b) === pilihan[f.label]) &&
        (!kata || [cari?.(b), ...kolom.map((k) => k.nilai?.(b))].join(" ").toLowerCase().includes(kata)),
    );
  }, [baris, cari, filter, kolom, pilihan, teks]);
  const columns = useMemo(
    () =>
      kolom.map((k, i) => ({
        id: k.judul,
        accessorFn: k.nilai,
        enableSorting: !!k.nilai,
        enableHiding: i !== 0,
      })),
    [kolom],
  );
  const table = useTable({
    features,
    data,
    columns,
    getRowId: kunci,
    sortDescFirst: false,
    enableRowSelection: (row) => seleksi && (hapus?.izin?.(row.original) ?? true),
    state: { columnVisibility },
    initialState: {
      pagination: { pageSize: ringkas ? 10 : 5, pageIndex: 0 },
    },
  });
  const { pagination, sorting } = table.state;
  const halaman = table.getRowModel().rows;
  const total = Math.max(1, table.getPageCount());
  const terlihat = kolom.filter((k) => table.getColumn(k.judul)?.getIsVisible());
  const dipilih = table
    .getSelectedRowModel()
    .rows.filter((r) => r.getCanSelect())
    .map((r) => r.original);
  const reset = () => {
    table.resetRowSelection();
    table.setPageIndex(0);
  };
  const semua = seleksi && (
    <Checkbox
      aria-label={`Pilih semua di halaman ini: ${label}`}
      disabled={!halaman.some((r) => r.getCanSelect())}
      checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
      onCheckedChange={(v) => table.toggleAllPageRowsSelected(v === true)}
    />
  );

  async function hapusPilihan() {
    if (!hapus || sibuk) return;
    setSibuk(true);
    const gagal: string[] = [];
    const ulang: Record<string, true> = {};
    // Endpoint menghapus per ID. Pertahankan pilihan yang gagal untuk dicoba kembali.
    for (const b of konfirmasi) {
      try {
        await hapus.jalankan(b);
      } catch (e) {
        ulang[kunci(b)] = true;
        gagal.push(`${nama(b)}: ${e instanceof Error ? e.message : "Gagal dihapus"}`);
      }
    }
    const berhasil = konfirmasi.length - gagal.length;
    table.setRowSelection(ulang);
    if (berhasil) toast.success(`${berhasil} data dihapus.`);
    if (gagal.length) toast.error(`${gagal.length} data gagal dihapus.`, { description: gagal[0] });
    setKonfirmasi([]);
    setSibuk(false);
    hapus.segarkan();
  }

  return (
    <section ref={wadah} aria-label={label} className="@container/dt min-w-0 space-y-3">
      {!ringkas && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 @4xl/dt:max-w-xs">
            <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
            <Input
              type="search"
              aria-label={`Cari ${label}`}
              placeholder={`Cari ${label.toLowerCase()}…`}
              className="pl-8"
              value={teks}
              onChange={(e) => {
                reset();
                setTeks(e.target.value);
              }}
            />
          </div>
          {filter.length > 0 && (
            <div className="order-last flex basis-full flex-wrap items-center gap-2 @4xl/dt:order-none @4xl/dt:basis-auto">
              {filter.map((f) => (
                <Select
                  key={f.label}
                  className={cn(
                    "w-fit @max-sm/dt:grow @sm/dt:max-w-56",
                    pilihan[f.label] && "border-primary/30 bg-accent text-accent-foreground dark:bg-accent",
                  )}
                  aria-label={`Filter ${f.label}`}
                  value={pilihan[f.label] ?? ""}
                  onValueChange={(v) => {
                    reset();
                    setPilihan({ ...pilihan, [f.label]: v });
                  }}
                >
                  <SelectItem value="">Semua {f.label}</SelectItem>
                  {[...new Set(baris.map(f.nilai).concat(pilihan[f.label] || ""))]
                    .filter(Boolean)
                    .sort()
                    .map((v) => (
                      <SelectItem key={v} value={v}>
                        {v}
                      </SelectItem>
                    ))}
                </Select>
              ))}
              {Object.values(pilihan).some(Boolean) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    reset();
                    setTeks("");
                    setPilihan({});
                  }}
                >
                  <X />
                  Reset
                </Button>
              )}
            </div>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="ml-auto">
                <Columns3 />
                Kolom
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table
                .getAllLeafColumns()
                .filter((c) => c.getCanHide())
                .map((c) => (
                  <DropdownMenuCheckboxItem
                    key={c.id}
                    checked={c.getIsVisible()}
                    onSelect={(e) => e.preventDefault()}
                    onCheckedChange={(v) => {
                      if (!v && c.getIsSorted()) table.resetSorting();
                      setManual((prev) => ({ ...prev, [c.id]: v }));
                    }}
                  >
                    {c.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {ringkasan?.(data, dipilih)}
      {dipilih.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted px-2 py-1 text-sm">
          <span>{dipilih.length} dipilih</span>
          <Button size="sm" variant="ghost" onClick={() => table.resetRowSelection()}>
            Batal
          </Button>
          {hapus && (
            <Button size="sm" variant="destructive" className="ml-auto" onClick={() => setKonfirmasi(dipilih)}>
              <Trash2 />
              Hapus pilihan
            </Button>
          )}
        </div>
      )}
      <div className="overflow-hidden rounded-lg border">
        <div className="flex items-center gap-2 border-b bg-muted/40 p-2 @xl/dt:hidden">
          {semua}
          <Select
            aria-label="Urutkan berdasarkan"
            size="sm"
            value={sorting[0]?.id ?? "initial"}
            onValueChange={(id) => table.setSorting(id === "initial" ? [] : [{ id, desc: false }])}
          >
            <SelectItem value="initial">Urutan awal</SelectItem>
            {terlihat
              .filter((k) => k.nilai)
              .map((k) => (
                <SelectItem key={k.judul} value={k.judul}>
                  {k.judul}
                </SelectItem>
              ))}
          </Select>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!sorting.length}
            aria-label="Balik urutan"
            onClick={() => table.setSorting([{ ...sorting[0], desc: !sorting[0].desc }])}
          >
            {sorting[0]?.desc ? <ArrowDown /> : <ArrowUp />}
          </Button>
        </div>
        <Table aria-label={label} className={cn("@max-xl/dt:block", kunciKolomPertama && !seleksi &&
          "@xl/dt:[&_tr>:first-child]:sticky @xl/dt:[&_tr>:first-child]:left-0 @xl/dt:[&_tr>:first-child]:z-10 @xl/dt:[&_tr>:first-child]:border-r @xl/dt:[&_th:first-child]:bg-muted @xl/dt:[&_td:first-child]:bg-card")}>
          <TableHeader className="bg-muted/40 @max-xl/dt:hidden">
            <TableRow>
              {seleksi && <TableHead className="w-9 pl-3">{semua}</TableHead>}
              {terlihat.map((k) => {
                const col = table.getColumn(k.judul)!;
                const urutan = col.getIsSorted();
                const Icon = urutan === "asc" ? ArrowUp : urutan === "desc" ? ArrowDown : ArrowUpDown;
                return (
                  <TableHead
                    key={k.judul}
                    aria-sort={urutan ? (urutan === "asc" ? "ascending" : "descending") : undefined}
                    className={cn("h-9 px-3 text-xs text-muted-foreground", k.kanan && "text-right")}
                  >
                    {k.nilai ? (
                      <button
                        className="inline-flex items-center gap-1 hover:text-foreground"
                        onClick={() => col.toggleSorting()}
                      >
                        {k.judul}
                        <Icon className="size-3.5" />
                      </button>
                    ) : (
                      k.judul
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody className="@max-xl/dt:block">
            {halaman.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className="@max-xl/dt:block @max-xl/dt:py-2"
              >
                {seleksi && (
                  <TableCell className="pl-3 @max-xl/dt:float-left @max-xl/dt:py-1">
                    <Checkbox
                      aria-label={`Pilih ${nama(row.original)}`}
                      disabled={!row.getCanSelect()}
                      checked={row.getIsSelected()}
                      onCheckedChange={(v) => row.toggleSelected(v === true)}
                    />
                  </TableCell>
                )}
                {terlihat.map((k, i) => (
                  <TableCell
                    key={k.judul}
                    className={cn(
                      "px-3 @max-xl/dt:flex @max-xl/dt:gap-2 @max-xl/dt:py-1",
                      k.kanan && "text-right",
                      i > 0 && "@max-xl/dt:justify-between @max-xl/dt:text-right",
                    )}
                  >
                    {i > 0 && <span className="text-xs text-muted-foreground @xl/dt:hidden">{k.judul}</span>}
                    <div
                      className={cn(
                        "min-w-0 wrap-anywhere whitespace-normal",
                        i === 0 && "flex-1 @xl/dt:max-w-sm @max-xl/dt:[&_.truncate]:whitespace-normal",
                        i === 0 && (kunciKolomPertama ? "@xl/dt:whitespace-nowrap" : "@xl/dt:min-w-44"),
                        k.kanan && "@xl/dt:whitespace-nowrap",
                      )}
                    >
                      {k.isi(row.original)}
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!halaman.length && <p className="p-5 text-center text-sm text-muted-foreground">Tidak ada data yang cocok.</p>}
      </div>
      {(!ringkas || total > 1) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{data.length} data</span>
          <div className="flex items-center gap-2 @xl/dt:ml-auto">
            Baris per halaman
            <Select
              aria-label="Baris per halaman"
              size="sm"
              className="w-[4.5rem]"
              value={String(pagination.pageSize)}
              onValueChange={(v) => {
                table.setPageSize(Number(v));
                table.setPageIndex(0);
              }}
            >
              {[5, 10, 20, 50, 100].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <span aria-live="polite" className="mr-2 @xl/dt:ml-3">
              Halaman {pagination.pageIndex + 1} dari {total}
            </span>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Halaman pertama"
              disabled={!pagination.pageIndex}
              onClick={() => table.setPageIndex(0)}
            >
              <ChevronsLeft />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Halaman sebelumnya"
              disabled={!pagination.pageIndex}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Halaman berikutnya"
              disabled={pagination.pageIndex >= total - 1}
              onClick={() => table.nextPage()}
            >
              <ChevronRight />
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Halaman terakhir"
              disabled={pagination.pageIndex >= total - 1}
              onClick={() => table.setPageIndex(total - 1)}
            >
              <ChevronsRight />
            </Button>
          </div>
        </div>
      )}
      {hapus && konfirmasi.length > 0 && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !sibuk) setKonfirmasi([]);
          }}
        >
          <DialogContent className="max-h-[90dvh] overflow-auto wrap-anywhere" showCloseButton={!sibuk}>
            <DialogHeader>
              <DialogTitle>
                Hapus {konfirmasi.length} data dari {label}?
              </DialogTitle>
              <DialogDescription>{hapus.pesan} Tindakan ini tidak dapat dibatalkan.</DialogDescription>
            </DialogHeader>
            <ul className="max-h-48 list-disc overflow-auto pl-5 text-sm">
              {konfirmasi.map((b) => (
                <li key={kunci(b)}>
                  {nama(b)} (#{kunci(b)})
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button variant="outline" disabled={sibuk} onClick={() => setKonfirmasi([])}>
                Batal
              </Button>
              <Button variant="destructive" disabled={sibuk} onClick={hapusPilihan}>
                {sibuk ? "Menghapus…" : "Hapus permanen"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
