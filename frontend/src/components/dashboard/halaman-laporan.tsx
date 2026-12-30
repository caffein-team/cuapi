"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FilePlus2, FileText, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem } from "@/components/ui/select";
import { api } from "@/lib/api/klien";
import { useLaporan } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { rentangTanggal, waktu } from "@/lib/format";
import { hitungPeriode } from "@/lib/periode";
import type { Platform, ReportItem } from "@/lib/tipe";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Kosong, Memuat } from "./kartu";
import { PlatformBadge, PLATFORM_META } from "./platform";
import { TanpaIzin } from "./tanpa-izin";

export function labelJenisLaporan(jenis: string): string {
  const peta: Record<string, string> = {
    performance: "Performa",
    executive: "Ringkasan eksekutif",
    weekly: "Mingguan",
    monthly: "Bulanan",
    custom: "Kustom",
  };
  return peta[jenis] ?? jenis;
}

export function HalamanLaporan() {
  const { boleh } = useAuth();
  const router = useRouter();
  const klien = useQueryClient();
  const bolehLihat = boleh("reports:view");
  const bolehKelola = boleh("reports:manage");
  const kueri = useLaporan();

  const bawaan = hitungPeriode("30");
  const [dialogBuka, setDialogBuka] = useState(false);
  const [judul, setJudul] = useState("");
  const [dari, setDari] = useState(bawaan.from);
  const [sampai, setSampai] = useState(bawaan.to);
  const [platform, setPlatform] = useState<"all" | Platform>("all");
  const [galat, setGalat] = useState<string | null>(null);
  const [akanDihapus, setAkanDihapus] = useState<ReportItem | null>(null);

  const buat = useMutation({
    mutationFn: () =>
      api.laporan.create({
        title: judul.trim() || undefined,
        periodStart: dari,
        periodEnd: sampai,
        platform: platform === "all" ? undefined : platform,
        type: "performance",
      }),
    onSuccess: (laporan) => {
      toast.success("Laporan berhasil dibuat.", { description: "Laporan dihitung dari metrik terbaru di database." });
      setDialogBuka(false);
      void klien.invalidateQueries({ queryKey: ["laporan"] });
      router.push(`/dashboard/laporan/${laporan.id}`);
    },
    onError: (err) => setGalat(err.message),
  });

  const hapus = useMutation({
    mutationFn: (id: number) => api.laporan.remove(id),
    onSuccess: () => {
      toast.success("Laporan dihapus.");
      setAkanDihapus(null);
      void klien.invalidateQueries({ queryKey: ["laporan"] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (!bolehLihat) {
    return (
      <Halaman judul="Laporan" keterangan="Buat dan ekspor laporan performa iklan siap kirim untuk klien atau manajemen.">
        <TanpaIzin izin="reports:view" />
      </Halaman>
    );
  }

  const bukaDialog = () => {
    const p = hitungPeriode("30");
    setJudul("");
    setDari(p.from);
    setSampai(p.to);
    setPlatform("all");
    setGalat(null);
    setDialogBuka(true);
  };

  const kirim = (e: FormEvent) => {
    e.preventDefault();
    if (!dari || !sampai) return setGalat("Tanggal mulai dan akhir wajib diisi.");
    if (dari > sampai) return setGalat("Tanggal mulai tidak boleh setelah tanggal akhir.");
    setGalat(null);
    buat.mutate();
  };

  const kolom: Kolom<ReportItem>[] = [
    {
      judul: "Laporan",
      nilai: (r) => r.title,
      isi: (r) => (
        <span className="flex min-w-0 flex-col">
          <Link
            href={`/dashboard/laporan/${r.id}`}
            className="truncate font-semibold text-primary underline-offset-2 hover:underline"
          >
            {r.title}
          </Link>
          <span className="line-clamp-2 text-[13px] leading-5 font-normal text-muted-foreground">{r.summary}</span>
        </span>
      ),
    },
    {
      judul: "Periode",
      nilai: (r) => r.periodStart,
      isi: (r) => <span className="whitespace-nowrap">{rentangTanggal(r.periodStart, r.periodEnd)}</span>,
    },
    {
      judul: "Platform",
      lebarMinimum: 740,
      nilai: (r) => r.platform ?? "",
      isi: (r) =>
        r.platform ? (
          <PlatformBadge platform={r.platform} />
        ) : (
          <span className="text-[13px] text-muted-foreground">Semua platform</span>
        ),
    },
    { judul: "Jenis", lebarMinimum: 970, nilai: (r) => labelJenisLaporan(r.type), isi: (r) => labelJenisLaporan(r.type) },
    {
      judul: "Dibuat",
      lebarMinimum: 845,
      nilai: (r) => r.createdAt,
      isi: (r) => (
        <span className="flex flex-col whitespace-nowrap">
          <span>{r.createdByName ?? "Sistem"}</span>
          <span className="text-[13px] leading-5 text-muted-foreground">{waktu(r.createdAt)}</span>
        </span>
      ),
    },
    {
      judul: "Aksi",
      isi: (r) => (
        <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <Button asChild variant="outline" size="sm" className="min-h-8">
            <Link href={`/dashboard/laporan/${r.id}`}>Buka</Link>
          </Button>
          {bolehKelola && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:bg-rugi-lembut hover:text-destructive"
              onClick={() => setAkanDihapus(r)}
              aria-label={`Hapus laporan ${r.title}`}
              title="Hapus laporan"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </span>
      ),
      kanan: true,
    },
  ];

  const data = kueri.data;

  return (
    <Halaman
      judul="Laporan"
      keterangan="Buat dan ekspor laporan performa iklan."
      aksi={
        bolehKelola && (
          <Button onClick={bukaDialog}>
            <Plus aria-hidden="true" />
            Buat laporan
          </Button>
        )
      }
    >
      {kueri.isLoading && <Memuat kartu={2} />}
      {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {data && (
        <>
          {data.reports.length === 0 ? (
            <Kosong
              ikon={<FileText className="size-5" />}
              judul="Belum ada laporan"
              keterangan="Buat laporan performa dari periode dan platform pilihan. Isinya dihitung otomatis dari metrik kampanye, diagnosis, dan usulan agen."
              aksi={
                bolehKelola ? (
                  <Button onClick={bukaDialog}>
                    <FilePlus2 aria-hidden="true" />
                    Buat laporan pertama
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Minta admin perusahaan atau pengguna dengan izin reports:manage untuk membuat laporan.
                  </p>
                )
              }
            />
          ) : (
            <Kartu className="gap-3">
              <DataTable
                label="Laporan"
                kolom={kolom}
                baris={data.reports}
                kunci={(r) => String(r.id)}
                cari={(r) => [r.summary, r.createdByName].join(" ")}
                filter={[
                  { label: "platform", nilai: (r) => (r.platform ? PLATFORM_META[r.platform].nama : "Lintas platform") },
                  { label: "jenis", nilai: (r) => labelJenisLaporan(r.type) },
                ]}
                hapus={
                  bolehKelola
                    ? {
                        pesan: "Laporan terpilih akan dihapus permanen.",
                        jalankan: (r) => api.laporan.remove(r.id),
                        segarkan: () => void klien.invalidateQueries({ queryKey: ["laporan"] }),
                      }
                    : undefined
                }
              />
            </Kartu>
          )}
        </>
      )}

      <Dialog open={dialogBuka} onOpenChange={(buka) => !buat.isPending && setDialogBuka(buka)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Buat laporan performa</DialogTitle>
            <DialogDescription>
              Cuapi akan menghitung ringkasan, KPI, rincian kampanye, diagnosis, dan rekomendasi untuk periode yang Anda
              pilih.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirim} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="laporan-judul">
                Judul <span className="font-normal text-muted-foreground">(opsional)</span>
              </Label>
              <Input
                id="laporan-judul"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Contoh: Laporan Kwartal 1 — Q1 2027"
                maxLength={140}
              />
              <p className="text-[13px] text-muted-foreground">
                Kosongkan untuk memakai judul otomatis berdasarkan periode.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="laporan-dari">Tanggal mulai</Label>
                <Input
                  id="laporan-dari"
                  type="date"
                  value={dari}
                  onChange={(e) => setDari(e.target.value)}
                  max={sampai || undefined}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="laporan-sampai">Tanggal akhir</Label>
                <Input
                  id="laporan-sampai"
                  type="date"
                  value={sampai}
                  onChange={(e) => setSampai(e.target.value)}
                  min={dari || undefined}
                  required
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="laporan-platform">Platform</Label>
              <Select id="laporan-platform" value={platform} onValueChange={(v: "all" | Platform) => setPlatform(v)}>
                <SelectItem value="all" description="Meta, Google, dan TikTok">Semua platform</SelectItem>
                <SelectItem value="meta">Meta Ads</SelectItem>
                <SelectItem value="google">Google Ads</SelectItem>
                <SelectItem value="tiktok">TikTok Ads</SelectItem>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["30", "30 hari"],
                  ["90", "90 hari"],
                  ["bulan-ini", "Bulan ini"],
                ] as const
              ).map(([nilai, teks]) => (
                <button
                  key={nilai}
                  type="button"
                  onClick={() => {
                    const p = hitungPeriode(nilai);
                    setDari(p.from);
                    setSampai(p.to);
                  }}
                  className="min-h-8 rounded-lg border bg-card px-3 text-[13px] font-medium hover:bg-muted"
                >
                  {teks}
                </button>
              ))}
            </div>
            {galat && (
              <p
                role="alert"
                className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
              >
                {galat}
              </p>
            )}
            <DialogFooter className="-mx-6 -mb-6 mt-1">
              <Button type="button" variant="outline" onClick={() => setDialogBuka(false)} disabled={buat.isPending}>
                Batal
              </Button>
              <Button type="submit" disabled={buat.isPending}>
                {buat.isPending ? "Menyusun laporan…" : "Buat laporan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(akanDihapus)} onOpenChange={(buka) => !buka && !hapus.isPending && setAkanDihapus(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus laporan?</DialogTitle>
            <DialogDescription>
              Laporan <strong className="font-semibold text-foreground">{akanDihapus?.title}</strong> akan dihapus permanen
              dari workspace ini.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button variant="outline" onClick={() => setAkanDihapus(null)} disabled={hapus.isPending}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => akanDihapus && hapus.mutate(akanDihapus.id)}
              disabled={hapus.isPending}
            >
              {hapus.isPending ? "Menghapus…" : "Ya, hapus laporan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Halaman>
  );
}
