"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronRight,
  Lightbulb,
  MousePointerClick,
  Plug,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { NavigasiBagian, usePeriodeAnalisis, ubahFilter } from "./navigasi-bagian";
import { toast } from "sonner";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/klien";
import { useRingkasan } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { angka, kali, persen, rupiah } from "@/lib/format";
import { hitungPeriode } from "@/lib/periode";
import type { KampanyePerforma, Platform } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { FilterPeriode, FilterPlatform } from "./filter-periode";
import { HalamanDetailKampanye } from "./halaman-detail-kampanye";
import { PilihKampanye } from "./pilih-kampanye";
import { TabelRiwayat } from "./riwayat-metrik";
import { GrafikTren, KeteranganGrafik } from "./grafik-tren";
import { Halaman } from "./halaman";
import { TanpaIzin } from "./tanpa-izin";
import { GagalMuat, JudulKartu, Kartu, Kosong, Memuat } from "./kartu";
import { Delta, Metrik, PlatformBadge } from "./platform";

const kolomTeratas = (opsi: string): Kolom<KampanyePerforma>[] => [
  {
    judul: "Kampanye",
    nilai: (c) => c.name,
    isi: (c) => (
      <span className="flex min-w-0 flex-col">
        <Link
          href={`/dashboard/kampanye/${c.id}?periode=${opsi}`}
          className="truncate font-semibold text-primary underline-offset-2 hover:underline"
        >
          {c.name}
        </Link>
        <span className="truncate text-[13px] leading-5 font-normal text-muted-foreground">{c.accountName}</span>
      </span>
    ),
  },
  { judul: "Platform", lebarMinimum: 780, nilai: (c) => c.platform, isi: (c) => <PlatformBadge platform={c.platform} /> },
  { judul: "Belanja", nilai: (c) => c.spend, isi: (c) => rupiah(c.spend), kanan: true },
  { judul: "Nilai Konversi", nilai: (c) => c.revenue, isi: (c) => rupiah(c.revenue), kanan: true },
  {
    judul: "ROAS",
    nilai: (c) => c.roas,
    isi: (c) => <span className={cn("font-semibold", c.roas < 1 && "text-destructive")}>{kali(c.roas)}</span>,
    kanan: true,
  },
  { judul: "Konversi", lebarMinimum: 910, nilai: (c) => c.conversions, isi: (c) => angka(c.conversions), kanan: true },
];

function KartuKpi({
  label,
  nilai,
  ikon,
  delta,
  arah,
  sebelumnya,
}: {
  label: string;
  nilai: string;
  ikon: React.ReactNode;
  delta: number | null;
  arah: "baik" | "netral";
  sebelumnya: string;
}) {
  return (
    <Kartu className="gap-1.5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span aria-hidden="true" className="inline-flex size-5 shrink-0 items-center justify-center text-muted-foreground">
          {ikon}
        </span>
      </div>
      <p className="text-xl font-semibold tracking-tight break-words">{nilai}</p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <Delta nilai={delta} arah={arah} />
        <span className="text-[13px] text-muted-foreground">Sebelumnya ({sebelumnya})</span>
      </div>
    </Kartu>
  );
}

export function HalamanRingkasan({ bagian = "performa" }: { bagian?: "performa" | "riwayat" | "temuan" | "teratas" }) {
  const { boleh } = useAuth();
  const cari = useSearchParams();
  const opsi = usePeriodeAnalisis();
  const kolom = useMemo(() => kolomTeratas(opsi), [opsi]);
  const pilihan = cari.get("platform");
  const platform: Platform | "all" = pilihan === "meta" || pilihan === "google" || pilihan === "tiktok" ? pilihan : "all";
  const setPlatform = (nilai: Platform | "all") => ubahFilter({ platform: nilai === "all" ? null : nilai, kampanye: null });
  const nomor = Number(cari.get("kampanye"));
  const id = bagian !== "teratas" && boleh("campaigns:view") && Number.isSafeInteger(nomor) && nomor > 0 ? nomor : null;
  const klien = useQueryClient();
  const periode = useMemo(() => hitungPeriode(opsi), [opsi]);
  const kueri = useRingkasan({ ...periode, platform }, id === null);
  const data = kueri.data;

  const syncSemua = useMutation({
    mutationFn: () => api.akun.syncAll(),
    onSuccess: (hasil) => {
      const berhasil = hasil.results.filter((r) => r.ok).length;
      const gagal = hasil.results.length - berhasil;
      if (gagal > 0) toast.warning(`${berhasil} akun tersinkron, ${gagal} gagal. Periksa halaman Akun Iklan.`);
      else toast.success(hasil.results[0]?.message ?? `${berhasil} akun berhasil disinkronkan.`);
      void klien.invalidateQueries({ queryKey: ["ringkasan"] });
      void klien.invalidateQueries({ queryKey: ["akun"] });
      void klien.invalidateQueries({ queryKey: ["kampanye"] });
      void klien.invalidateQueries({ queryKey: ["kampanye-detail"] });
      void klien.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (!boleh("dashboard:view")) return <TanpaIzin izin="dashboard:view" />;
  const filter = (
    <>
      <NavigasiBagian grup="analisis" kampanye={id !== null} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilterPeriode nilai={opsi} onChange={(periode) => ubahFilter({ periode })} />
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {id ? (
            <Button variant="outline" onClick={() => setPlatform("all")}>
              Semua kampanye
            </Button>
          ) : (
            <FilterPlatform nilai={platform} onChange={setPlatform} />
          )}
          {bagian !== "teratas" && boleh("campaigns:view") && (
            <PilihKampanye
              id={id}
              platform={platform}
              periode={periode}
              pilih={(c) => ubahFilter({ kampanye: c ? String(c.id) : null, platform: c?.platform ?? null })}
            />
          )}{" "}
        </div>
      </div>
    </>
  );

  if (id !== null && bagian !== "teratas") {
    return <HalamanDetailKampanye key={id} id={id} bagian={bagian} filterDashboard={filter} />;
  }

  const aksi = (
    <>
      {data?.mode === "demo" && (
        <Badge variant="netral" title="Metrik dihasilkan oleh generator demo bawaan backend (ADS_MODE=demo).">
          Mode demo
        </Badge>
      )}
      {bagian === "performa" && boleh("campaigns:sync") && (
        <Button variant="outline" onClick={() => syncSemua.mutate()} disabled={syncSemua.isPending}>
          <RefreshCw aria-hidden="true" className={cn(syncSemua.isPending && "animate-spin")} />
          {syncSemua.isPending ? "Menyinkronkan…" : "Sinkronkan data"}
        </Button>
      )}
    </>
  );

  return (
    <Halaman
      judul={{ performa: "Ringkasan", riwayat: "Riwayat performa", temuan: "Temuan", teratas: "Kampanye teratas" }[bagian]}
      keterangan={
        {
          performa: "Performa iklan Anda di semua akun.",
          riwayat: "Metrik harian dan bulanan sesuai filter.",
          temuan: "Kampanye yang perlu perhatian dan peluang peningkatan anggaran.",
          teratas: "Kampanye dengan belanja terbesar dalam periode ini.",
        }[bagian]
      }
      periode={data?.periode.label}
      aksi={aksi}
    >
      {filter}

      {kueri.isLoading && <Memuat kartu={3} />}
      {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {data && !data.adaData && (
        <Kartu className="items-start gap-4">
          <Kosong
            className="w-full border-0 bg-transparent py-4"
            ikon={platform === "all" ? <Plug className="size-5" /> : <Target className="size-5" />}
            judul={
              data.akun.total === 0
                ? "Hubungkan akun iklan pertama Anda"
                : platform !== "all"
                  ? "Tidak ada data untuk platform ini"
                  : "Belum ada metrik pada periode ini"
            }
            keterangan={
              data.akun.total === 0
                ? "Tambahkan akun Meta Ads, Google Ads, atau TikTok Ads beserta token aksesnya. Cuapi akan menarik kampanye dan metrik hariannya ke dashboard ini."
                : platform !== "all"
                  ? "Coba pilih platform lain atau tampilkan semua platform untuk melihat data yang tersedia."
                  : "Akun iklan sudah terhubung, tetapi belum ada metrik untuk periode ini. Sinkronkan akun untuk menarik data terbaru."
            }
            aksi={
              <>
                {data.akun.total === 0 && (
                  <Button asChild>
                    <Link href="/dashboard/akun">Kelola Akun Iklan</Link>
                  </Button>
                )}
                {platform !== "all" && (
                  <Button variant="outline" onClick={() => setPlatform("all")}>
                    Tampilkan semua platform
                  </Button>
                )}
                {data.akun.total > 0 && boleh("campaigns:sync") && (
                  <Button onClick={() => syncSemua.mutate()} disabled={syncSemua.isPending}>
                    <RefreshCw aria-hidden="true" className={cn(syncSemua.isPending && "animate-spin")} />
                    {syncSemua.isPending ? "Menyinkronkan…" : "Sinkronkan semua akun"}
                  </Button>
                )}
              </>
            }
          />
        </Kartu>
      )}

      {data && data.adaData && (
        <>
          {bagian === "performa" && (
            <>
              <div className="grid gap-3 @md/dashboard:grid-cols-2 @5xl/dashboard:grid-cols-4">
                <KartuKpi
                  label="Belanja Iklan"
                  nilai={rupiah(data.ringkasan.spend)}
                  ikon={<Wallet className="size-[18px]" />}
                  delta={data.perbandingan.spend}
                  arah="netral"
                  sebelumnya={rupiah(data.sebelumnya.spend)}
                />
                <KartuKpi
                  label="Nilai Konversi"
                  nilai={rupiah(data.ringkasan.revenue)}
                  ikon={<TrendingUp className="size-[18px]" />}
                  delta={data.perbandingan.revenue}
                  arah="baik"
                  sebelumnya={rupiah(data.sebelumnya.revenue)}
                />
                <KartuKpi
                  label="ROAS"
                  nilai={kali(data.ringkasan.roas)}
                  ikon={<Target className="size-[18px]" />}
                  delta={data.perbandingan.roas}
                  arah="baik"
                  sebelumnya={kali(data.sebelumnya.roas)}
                />
                <KartuKpi
                  label="Konversi"
                  nilai={angka(data.ringkasan.conversions)}
                  ikon={<MousePointerClick className="size-[18px]" />}
                  delta={data.perbandingan.conversions}
                  arah="baik"
                  sebelumnya={angka(data.sebelumnya.conversions)}
                />
              </div>

              <Kartu className="gap-3">
                <JudulKartu judul="Efisiensi" keterangan="Metrik turunan dari total periode terpilih." />
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 @2xl/dashboard:grid-cols-4">
                  <Metrik label="Tayangan" nilai={angka(data.ringkasan.impressions)} />
                  <Metrik label="Klik" nilai={angka(data.ringkasan.clicks)} />
                  <Metrik label="CTR" nilai={persen(data.ringkasan.ctrPct, 2)} />
                  <Metrik label="CPC" nilai={rupiah(data.ringkasan.cpc)} />
                  <Metrik label="CPM" nilai={rupiah(data.ringkasan.cpm)} />
                  <Metrik label="CVR" nilai={persen(data.ringkasan.cvrPct, 2)} />
                  <Metrik label="CPA" nilai={rupiah(data.ringkasan.cpa)} />
                  <Metrik label="Nilai per konversi" nilai={rupiah(data.ringkasan.valuePerConversion)} />
                </dl>
              </Kartu>

              <div className="grid gap-4 luas:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] luas:gap-5">
                <Kartu className="gap-3">
                  <div className="flex flex-col gap-2">
                    <JudulKartu
                      judul="Tren harian"
                      keterangan={`Belanja, nilai konversi, dan ROAS per hari pada ${data.periode.label}.`}
                    />
                    <KeteranganGrafik />
                  </div>
                  <GrafikTren data={data.harian} />
                </Kartu>

                <Kartu className="gap-3">
                  <JudulKartu judul="Komposisi platform" keterangan="Klik salah satu platform untuk memfilter dashboard." />
                  {data.platform.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Belum ada data platform pada periode ini.</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {data.platform.map((p) => {
                        const dipilih = platform === p.platform;
                        return (
                          <li key={p.platform}>
                            <button
                              type="button"
                              aria-pressed={dipilih}
                              onClick={() => setPlatform(dipilih ? "all" : p.platform)}
                              className={cn(
                                "flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors",
                                dipilih ? "border-primary bg-accent/60" : "border-border hover:bg-muted/70",
                              )}
                            >
                              <span className="flex items-center justify-between gap-2">
                                <PlatformBadge platform={p.platform} />
                                <span className="text-base font-bold">{kali(p.roas)}</span>
                              </span>
                              <span aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                <span
                                  className="block h-full rounded-full bg-primary"
                                  style={{ width: `${Math.max(2, Math.min(100, p.shareSpendPct))}%` }}
                                />
                              </span>
                              <span className="flex flex-wrap items-center justify-between gap-x-2 text-[13px] text-muted-foreground">
                                <span>
                                  Belanja {rupiah(p.spend)} · {persen(p.shareSpendPct, 1)}
                                </span>
                                <span>{angka(p.conversions)} konversi</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <p className="mt-auto border-t pt-3 text-[13px] text-muted-foreground">
                    {data.akun.total} akun terhubung: {data.akun.perPlatform.meta} Meta, {data.akun.perPlatform.google}{" "}
                    Google, {data.akun.perPlatform.tiktok} TikTok.
                  </p>
                </Kartu>
              </div>
            </>
          )}
          {bagian === "riwayat" && <TabelRiwayat history={data.history} />}
          {bagian === "temuan" && (
            <>
              {" "}
              {data.pendingProposals > 0 && boleh("agent:use") && (
                <section className="flex flex-col gap-3 rounded-lg border border-awas-garis bg-awas px-4 py-3 text-awas-teks sm:flex-row sm:items-center">
                  <Sparkles aria-hidden="true" className="size-[18px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm leading-5 font-semibold">
                      {data.pendingProposals} usulan aksi agen AI menunggu persetujuan Anda
                    </h2>
                    <p className="text-sm leading-5">
                      Agen tidak mengubah anggaran atau status kampanye tanpa persetujuan Anda.
                    </p>
                  </div>
                  <Button asChild variant="outline" className="border-awas-garis bg-card text-foreground hover:bg-card/80">
                    <Link href="/dashboard/agen?tab=usulan">Tinjau usulan</Link>
                  </Button>
                </section>
              )}
              <div className="grid gap-4 lebar:grid-cols-2 lebar:gap-5">
                <Kartu className="gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <JudulKartu
                      judul="Perlu perhatian"
                      keterangan="Kampanye aktif dengan indikasi pemborosan atau margin tipis."
                    />
                    {data.perhatian.length > 0 && <Badge variant="awas">{data.perhatian.length} temuan</Badge>}
                  </div>
                  {data.perhatian.length === 0 ? (
                    <p className="flex items-center gap-2 rounded-lg bg-accent/60 px-3 py-2.5 text-sm text-accent-foreground">
                      <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
                      Tidak ada kampanye yang perlu perhatian pada periode ini.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {data.perhatian.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/dashboard/kampanye/${item.campaignId}/temuan?periode=${opsi}`}
                            className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-muted"
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                "mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md",
                                item.jenis === "rugi" ? "bg-rugi-lembut text-destructive" : "bg-awas text-awas-teks",
                              )}
                            >
                              <TriangleAlert className="size-4" />
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="font-semibold">{item.judul}</span>
                              <span className="line-clamp-2 text-sm leading-5 text-muted-foreground">{item.keterangan}</span>
                            </span>
                            <ChevronRight
                              aria-hidden="true"
                              className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </Kartu>

                <Kartu className="gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <JudulKartu
                      judul="Peluang scaling"
                      keterangan="Kampanye dengan ROAS kuat yang layak ditambah anggaran."
                    />
                    {data.peluang.length > 0 && <Badge variant="untung">{data.peluang.length} peluang</Badge>}
                  </div>
                  {data.peluang.length === 0 ? (
                    <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
                      Belum ada peluang scaling yang terdeteksi pada periode ini.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {data.peluang.map((item) => (
                        <li key={`${item.campaignId}-${item.type}`}>
                          <Link
                            href={`/dashboard/kampanye/${item.campaignId}/temuan?periode=${opsi}`}
                            className="group -mx-2 flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-muted"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground"
                            >
                              <Lightbulb className="size-4" />
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="font-semibold">
                                {item.campaignName}: {item.title}
                              </span>
                              <span className="line-clamp-2 text-sm leading-5 text-muted-foreground">
                                {item.description}
                              </span>
                              <span className="text-[13px] font-medium text-primary">{item.recommendation}</span>
                            </span>
                            <ChevronRight
                              aria-hidden="true"
                              className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </Kartu>
              </div>
            </>
          )}
          {bagian === "teratas" && (
            <Kartu>
              {data.kampanyeTeratas.length === 0 ? (
                <Kosong
                  judul="Belum ada kampanye dengan belanja"
                  keterangan="Sinkronkan akun iklan untuk menarik data kampanye."
                />
              ) : (
                <DataTable label="Kampanye teratas" kolom={kolom} baris={data.kampanyeTeratas} kunci={(c) => String(c.id)} />
              )}
            </Kartu>
          )}{" "}
        </>
      )}
    </Halaman>
  );
}
