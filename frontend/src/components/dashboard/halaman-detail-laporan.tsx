"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Download } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { Select, SelectItem } from "@/components/ui/select";
import { toast } from "sonner";
import { DataTable, type Kolom } from "@/components/bersama/tabel";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { rentangTanggal, waktu } from "@/lib/format";
import type { ReportSection } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Memuat } from "./kartu";

import { TanpaIzin } from "./tanpa-izin";
import { PLATFORM_META } from "./platform";

type BarisTabel = { id: string; sel: string[] };

const tampakNumerik = (teks: string) => /^[−\-+]?(Rp)?\s?[\d.,]+\s?(%|x)?$/.test(teks.trim());

function nilaiMetrik(teks: string) {
  const angka = teks.replace("−", "-").replace(/[^0-9.,-]/g, "");
  // ROAS dan CTR memakai desimal titik, sedangkan Rupiah dan jumlah memakai pemisah ribuan Indonesia.
  return Number(/[%x]$/.test(teks) ? angka.replace(",", ".") : angka.replaceAll(".", "").replace(",", "."));
}

function BagianLaporan({ bagian }: { bagian: ReportSection }) {
  if (bagian.type === "paragraph") {
    return (
      <Kartu className="gap-1.5">
        {bagian.title && <h2 className="text-base font-semibold">{bagian.title}</h2>}
        <p className="text-[15px] leading-[26px] whitespace-pre-wrap text-foreground/90">{bagian.text}</p>
      </Kartu>
    );
  }

  if (bagian.type === "kpi") {
    return (
      <Kartu className="gap-3">
        <h2 className="text-base font-semibold">{bagian.title}</h2>
        <dl className="grid grid-cols-2 gap-3 luas:grid-cols-4">
          {bagian.items.map((item, i) => (
            <div
              key={`${item.label}-${i}`}
              className="flex min-w-0 flex-col gap-1 rounded-xl border bg-background px-4 py-3"
            >
              <dt className="text-[13px] leading-5 text-muted-foreground">{item.label}</dt>
              <dd className="text-[19px] leading-7 font-bold break-words">{item.value}</dd>
              {item.hint && <dd className="text-[12px] leading-4 text-muted-foreground">{item.hint}</dd>}
            </div>
          ))}
        </dl>
      </Kartu>
    );
  }

  if (bagian.type === "table") {
    const baris: BarisTabel[] = bagian.rows.map((sel, i) => ({ id: String(i), sel }));
    const kanan = bagian.columns.map(
      (_, idx) => idx > 0 && baris.length > 0 && baris.every((b) => tampakNumerik(b.sel[idx] ?? "")),
    );
    const kolom: Kolom<BarisTabel>[] = bagian.columns.map((judul, idx) => ({
      judul,
      kanan: kanan[idx],
      nilai: (b) => (kanan[idx] ? nilaiMetrik(b.sel[idx]) : (b.sel[idx] ?? "")),
      isi: (b) => <span className={cn(idx > 0 && "break-words")}>{b.sel[idx] ?? "—"}</span>,
    }));
    return (
      <Kartu className="gap-3">
        <h2 className="text-base font-semibold">{bagian.title}</h2>
        {baris.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada baris data untuk tabel ini.</p>
        ) : (
          <DataTable label={bagian.title} kolom={kolom} baris={baris} kunci={(b) => b.id} />
        )}
      </Kartu>
    );
  }

  return (
    <Kartu className="gap-3">
      <h2 className="text-base font-semibold">{bagian.title}</h2>
      {bagian.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Tidak ada poin pada bagian ini.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {bagian.items.map((item, i) => (
            <li key={i} className="flex gap-2.5 text-[15px] leading-[25px]">
              <Check aria-hidden="true" className="mt-[3.5px] size-[18px] shrink-0 text-primary" />
              <span className="min-w-0 break-words">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </Kartu>
  );
}

function unduhMarkdown(nama: string, isi: string) {
  const blob = new Blob([isi], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama.endsWith(".md") ? nama : `${nama}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function HalamanDetailLaporan({ id }: { id: number }) {
  const { boleh } = useAuth();
  const bolehLihat = boleh("reports:view");
  const kueri = useQuery({
    queryKey: ["laporan-detail", id],
    queryFn: () => api.laporan.detail(id),
    enabled: bolehLihat && Number.isFinite(id),
  });

  const ekspor = useMutation({
    mutationFn: () => api.laporan.export(id),
    onSuccess: (res) => {
      unduhMarkdown(res.filename, res.markdown);
      toast.success("Laporan diekspor sebagai Markdown.", { description: res.filename });
    },
    onError: (err) => toast.error(err.message),
  });

  const laporan = kueri.data;
  const router = useRouter();
  const cari = useSearchParams();
  const isi = laporan?.content;
  const daftar: ReportSection[] = [...(isi?.sections ?? [])];
  if (isi?.ringkasan) {
    const awal = daftar[0];
    const ringkasan: ReportSection = { type: "paragraph", title: "Ringkasan eksekutif", text: isi.ringkasan };
    if (awal?.type === "paragraph" && isi.ringkasan.startsWith(awal.text)) daftar[0] = ringkasan;
    else daftar.unshift(ringkasan);
  }
  const nomor = Number(cari.get("bagian"));
  const indeks = Number.isInteger(nomor) && daftar[nomor] ? nomor : 0;
  const bagian = daftar[indeks];

  if (!bolehLihat) {
    return (
      <Halaman
        judul="Detail laporan"
        keterangan="Laporan performa iklan yang siap dibagikan."
        induk={{ nama: "Laporan", tujuan: "/dashboard/laporan" }}
      >
        <TanpaIzin izin="reports:view" />
      </Halaman>
    );
  }

  return (
    <Halaman
      judul={laporan?.title ?? (kueri.error ? "Laporan tidak ditemukan" : "Memuat laporan…")}
      keterangan={
        laporan
          ? `Dibuat oleh ${laporan.createdByName ?? "Sistem"} · ${waktu(laporan.createdAt)}`
          : "Menyusun tampilan laporan."
      }
      induk={{ nama: "Laporan", tujuan: "/dashboard/laporan" }}
      periode={
        laporan
          ? `${rentangTanggal(laporan.periodStart, laporan.periodEnd)} · ${laporan.platform ? PLATFORM_META[laporan.platform].nama : "Semua platform"}`
          : undefined
      }
      aksi={
        laporan && (
          <Button onClick={() => ekspor.mutate()} disabled={ekspor.isPending}>
            <Download aria-hidden="true" />
            {ekspor.isPending ? "Mengekspor…" : "Ekspor laporan lengkap"}
          </Button>
        )
      }
    >
      {kueri.isLoading && <Memuat kartu={3} />}
      {kueri.error && !laporan && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {laporan &&
        (bagian ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="bagian-laporan" className="text-sm font-medium">
                Bagian laporan
              </label>
              <Select
                id="bagian-laporan"
                className="w-fit max-w-full"
                value={String(indeks)}
                onValueChange={(v) => router.push(`/dashboard/laporan/${id}?bagian=${v}`)}
              >
                {daftar.map((item, i) => (
                  <SelectItem key={i} value={String(i)}>
                    {item.title || `Bagian ${i + 1}`}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <BagianLaporan key={indeks} bagian={bagian} />
          </>
        ) : (
          <Kartu>{laporan.content?.ringkasan || "Belum ada isi laporan."}</Kartu>
        ))}
    </Halaman>
  );
}
