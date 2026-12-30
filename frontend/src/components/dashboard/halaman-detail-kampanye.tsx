"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CirclePause,
  CirclePlay,
  Lightbulb,
  MessageCircle,
  MousePointerClick,
  Target,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { angka, bacaRupiah, kali, persen, rupiah, tanggalPendek, waktu, waktuRelatif } from "@/lib/format";
import { hitungPeriode } from "@/lib/periode";
import { NavigasiBagian, usePeriodeAnalisis, ubahFilter } from "./navigasi-bagian";
import type { DiagnosisItem, KampanyePerforma, ProposalRingkas } from "@/lib/tipe";
import { FilterPeriode } from "./filter-periode";
import { TabelRiwayat } from "./riwayat-metrik";
import { GrafikTren, KeteranganGrafik } from "./grafik-tren";
import { Halaman } from "./halaman";
import { GagalMuat, JudulKartu, Kartu, Kosong, Memuat } from "./kartu";
import { BadgeStatusKampanye, BadgeStatusUsulan, Delta, Metrik, PlatformBadge, TingkatKeyakinan } from "./platform";
import { labelAksi } from "./usulan-agen";

const MIN_ANGGARAN = 10_000;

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

function KartuDiagnosis({ item }: { item: DiagnosisItem }) {
  const aksi = item.suggestedAction;
  const nilaiBaru = aksi.newDailyBudget ? rupiah(aksi.newDailyBudget) : null;
  return (
    <article className="flex flex-col gap-2.5 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] leading-6 font-semibold">{item.title}</h3>
        <TingkatKeyakinan severity={item.severity} />
      </div>
      <p className="text-sm leading-[21px] text-muted-foreground">{item.description}</p>
      <p className="flex items-start gap-2 rounded-lg bg-accent/60 px-3 py-2 text-sm leading-5 text-accent-foreground">
        <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-semibold">Saran: </span>
          {item.recommendation}
        </span>
      </p>
      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted-foreground">
        <div className="inline-flex gap-1">
          <dt>ROAS</dt>
          <dd className="font-semibold text-foreground">{kali(item.metric.roas)}</dd>
        </div>
        <div className="inline-flex gap-1">
          <dt>Belanja</dt>
          <dd className="font-semibold text-foreground">{rupiah(item.metric.spend)}</dd>
        </div>
        <div className="inline-flex gap-1">
          <dt>CTR</dt>
          <dd className="font-semibold text-foreground">{persen(item.metric.ctrPct, 2)}</dd>
        </div>
        <div className="inline-flex gap-1">
          <dt>Anggaran/hari</dt>
          <dd className="font-semibold text-foreground">{rupiah(item.metric.dailyBudget)}</dd>
        </div>
        <div className="inline-flex gap-1">
          <dt>CPA</dt>
          <dd className="font-semibold text-foreground">{rupiah(item.metric.cpa)}</dd>
        </div>
      </dl>
      <p className="text-[13px] leading-5 text-muted-foreground">
        <span className="font-semibold text-foreground">Tindakan disarankan: </span>
        {labelAksi(aksi.type)}
        {nilaiBaru ? ` menjadi ${nilaiBaru}/hari` : ""}.
      </p>
    </article>
  );
}

function DaftarUsulanKampanye({ daftar }: { daftar: ProposalRingkas[] }) {
  if (daftar.length === 0) {
    return (
      <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
        Belum ada usulan agen untuk kampanye ini. Buka Agen AI dan minta analisis untuk kampanye ini.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-2.5">
      {daftar.map((u) => (
        <li key={u.id} className="flex flex-col gap-1.5 rounded-xl border bg-card p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-sm leading-5 font-semibold">{u.title}</p>
            <BadgeStatusUsulan status={u.status} />
          </div>
          <p className="text-sm leading-5 text-muted-foreground">{u.description}</p>
          <p className="text-[13px] leading-5 text-muted-foreground">
            <span className="font-semibold text-foreground">Alasan: </span>
            {u.rationale}
          </p>
          {u.result && (
            <p className="rounded-lg bg-muted px-2.5 py-1.5 text-[13px] leading-5">
              <span className="font-semibold">Hasil: </span>
              {u.result}
            </p>
          )}
          <p className="text-[12px] text-muted-foreground" title={waktu(u.createdAt)}>
            Dibuat {waktuRelatif(u.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function HalamanDetailKampanye({
  id,
  filterDashboard,
  bagian = "performa",
}: {
  id: number;
  filterDashboard?: React.ReactNode;
  bagian?: "performa" | "riwayat" | "temuan";
}) {
  const { boleh } = useAuth();
  const klien = useQueryClient();
  const opsi = usePeriodeAnalisis();
  const periode = useMemo(() => hitungPeriode(opsi), [opsi]);
  const [dialogAnggaran, setDialogAnggaran] = useState(false);
  const [anggaranTeks, setAnggaranTeks] = useState("");
  const [galatAnggaran, setGalatAnggaran] = useState<string | null>(null);

  const bolehLihat = boleh("campaigns:view");
  const bolehKelola = boleh("campaigns:manage");

  const kueri = useQuery({
    queryKey: ["kampanye-detail", id, periode.from, periode.to],
    queryFn: () => api.kampanye.detail(id, periode),
    enabled: bolehLihat && Number.isFinite(id),
  });

  const segarkan = () => {
    for (const kunci of [["kampanye-detail", id], ["kampanye"], ["ringkasan"], ["proposals"]]) {
      void klien.invalidateQueries({ queryKey: kunci });
    }
  };

  const ubahStatus = useMutation({
    mutationFn: (status: "ACTIVE" | "PAUSED") => api.kampanye.update(id, { status }),
    onSuccess: (res) => {
      toast.success(res.message || "Status kampanye diperbarui.");
      segarkan();
    },
    onError: (err) => toast.error(err.message),
  });

  const ubahAnggaran = useMutation({
    mutationFn: (dailyBudget: number) => api.kampanye.update(id, { dailyBudget }),
    onSuccess: (res) => {
      toast.success(res.message || "Anggaran harian diperbarui.");
      setDialogAnggaran(false);
      setGalatAnggaran(null);
      segarkan();
    },
    onError: (err) => setGalatAnggaran(err.message),
  });

  const data = kueri.data;
  const kampanye: KampanyePerforma | undefined = data?.kampanye;

  const bukaDialogAnggaran = () => {
    if (!kampanye) return;
    setAnggaranTeks(String(kampanye.dailyBudget));
    setGalatAnggaran(null);
    setDialogAnggaran(true);
  };

  const kirimAnggaran = (e: FormEvent) => {
    e.preventDefault();
    const nilai = bacaRupiah(anggaranTeks);
    if (nilai < MIN_ANGGARAN) {
      setGalatAnggaran(`Anggaran harian minimal ${rupiah(MIN_ANGGARAN)}.`);
      return;
    }
    setGalatAnggaran(null);
    ubahAnggaran.mutate(nilai);
  };

  return (
    <Halaman
      judul={kampanye?.name ?? (kueri.error ? "Kampanye tidak ditemukan" : "Detail kampanye")}
      keterangan={
        kampanye ? kampanye.accountName : "Analisis tren harian, diagnosis, dan riwayat usulan agen untuk kampanye ini."
      }
      induk={{ nama: "Kampanye", tujuan: "/dashboard/kampanye" }}
      periode={data?.periode.label}
      aksi={
        <>
          {data?.mode === "demo" && <Badge variant="netral">Mode demo</Badge>}
          {bagian === "performa" && kampanye && boleh("crm:view") && (
            <Button asChild variant="outline">
              <Link href={`/dashboard/crm?kampanye=${id}`}>Prospek CRM</Link>
            </Button>
          )}
          {bagian === "performa" &&
            kampanye &&
            bolehKelola &&
            (kampanye.status === "ACTIVE" || kampanye.status === "PAUSED") && (
              <>
                <Button
                  variant="outline"
                  onClick={() => ubahStatus.mutate(kampanye.status === "ACTIVE" ? "PAUSED" : "ACTIVE")}
                  disabled={ubahStatus.isPending}
                >
                  {kampanye.status === "ACTIVE" ? <CirclePause aria-hidden="true" /> : <CirclePlay aria-hidden="true" />}
                  {ubahStatus.isPending
                    ? "Memproses…"
                    : kampanye.status === "ACTIVE"
                      ? "Jeda kampanye"
                      : "Aktifkan kampanye"}
                </Button>
                <Button variant="outline" onClick={bukaDialogAnggaran} disabled={ubahStatus.isPending}>
                  <Wallet aria-hidden="true" />
                  Ubah anggaran
                </Button>
              </>
            )}
          {bagian === "temuan" && boleh("agent:use") && (
            <Button asChild>
              <Link href="/dashboard/agen">
                <MessageCircle aria-hidden="true" />
                Tanya Agen AI
              </Link>
            </Button>
          )}
        </>
      }
    >
      {!bolehLihat ? (
        <Kartu>
          <p className="text-sm text-muted-foreground">Anda tidak memiliki izin melihat kampanye (campaigns:view).</p>
        </Kartu>
      ) : (
        <>
          {filterDashboard ?? (
            <>
              <NavigasiBagian grup="analisis" detail={id} />
              <div>
                <FilterPeriode nilai={opsi} onChange={(periode) => ubahFilter({ periode })} />
              </div>
            </>
          )}

          {kueri.isLoading && <Memuat kartu={3} />}
          {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

          {data && kampanye && (
            <>
              {bagian === "performa" && (
                <>
                  {" "}
                  <Kartu className="gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformBadge platform={kampanye.platform} />
                      <BadgeStatusKampanye status={kampanye.status} />
                      {kampanye.startDate && (
                        <span className="text-[13px] text-muted-foreground">Mulai {tanggalPendek(kampanye.startDate)}</span>
                      )}
                      <span className="text-[13px] text-muted-foreground">#{kampanye.id}</span>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                      <Metrik label="Akun iklan" nilai={kampanye.accountName} />
                      <Metrik label="Tujuan kampanye" nilai={kampanye.objective || "—"} />
                      <Metrik label="Anggaran harian" nilai={rupiah(kampanye.dailyBudget)} />
                      <Metrik
                        label="Utilisasi anggaran"
                        nilai={`${angka(kampanye.budgetUtilization)}%`}
                        className={kampanye.budgetUtilization > 100 ? "[&_dd]:text-awas-teks" : undefined}
                      />
                    </dl>
                  </Kartu>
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
                    <JudulKartu judul="Efisiensi" keterangan="Metrik turunan kampanye untuk periode terpilih." />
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
                  <Kartu className="gap-3">
                    <div className="flex flex-col gap-2">
                      <JudulKartu
                        judul="Tren harian"
                        keterangan={`Belanja, nilai konversi, dan ROAS per hari pada ${data.periode.label}.`}
                      />
                      <KeteranganGrafik />
                    </div>
                    {data.harian.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        Belum ada metrik harian pada periode ini.
                      </p>
                    ) : (
                      <GrafikTren data={data.harian} />
                    )}
                  </Kartu>
                </>
              )}
              {bagian === "riwayat" && <TabelRiwayat history={data.history} />}
              {bagian === "temuan" && (
                <div className="grid gap-4 lebar:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lebar:gap-5">
                  <Kartu className="gap-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <JudulKartu
                        judul="Diagnosis otomatis"
                        keterangan="Temuan dari aturan analisis Cuapi untuk kampanye ini."
                      />
                      {data.diagnosis.length > 0 && <Badge variant="awas">{data.diagnosis.length} temuan</Badge>}
                    </div>
                    {data.diagnosis.length === 0 ? (
                      <p className="flex items-center gap-2 rounded-lg bg-accent/60 px-3 py-2.5 text-sm text-accent-foreground">
                        <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
                        Tidak ada temuan yang perlu ditindaklanjuti pada periode ini.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {data.diagnosis.map((d) => (
                          <KartuDiagnosis key={`${d.campaignId}-${d.type}`} item={d} />
                        ))}
                      </div>
                    )}
                  </Kartu>

                  <Kartu className="gap-3.5">
                    <JudulKartu judul="Usulan agen" keterangan="Usulan yang menunggu keputusan untuk kampanye ini." />
                    <DaftarUsulanKampanye daftar={data.proposals} />
                    {boleh("agent:use") && (
                      <Button asChild variant="outline" className="w-fit">
                        <Link href="/dashboard/agen?tab=usulan">Tinjau usulan</Link>
                      </Button>
                    )}
                  </Kartu>
                </div>
              )}
            </>
          )}

          {data && !kampanye && (
            <Kosong
              judul="Kampanye tidak ditemukan"
              keterangan="Kampanye mungkin sudah dihapus bersama akun iklannya."
              aksi={
                <Button asChild variant="outline">
                  <Link href="/dashboard/kampanye">Kembali ke daftar kampanye</Link>
                </Button>
              }
            />
          )}
        </>
      )}

      <Dialog open={dialogAnggaran} onOpenChange={(buka) => !ubahAnggaran.isPending && setDialogAnggaran(buka)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah anggaran harian</DialogTitle>
            <DialogDescription>
              Anggaran harian kampanye <strong className="font-semibold text-foreground">{kampanye?.name}</strong> saat ini{" "}
              {kampanye ? rupiah(kampanye.dailyBudget) : "—"}. Perubahan langsung disimpan ke database dan dicatat di log
              audit.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimAnggaran} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="anggaran-baru">Anggaran harian baru (Rp)</Label>
              <Input
                id="anggaran-baru"
                inputMode="numeric"
                value={anggaranTeks}
                onChange={(e) => setAnggaranTeks(e.target.value.replace(/[^\d]/g, ""))}
                placeholder={String(MIN_ANGGARAN)}
                autoFocus
                required
              />
              <p className="text-[13px] leading-5 text-muted-foreground">
                Minimal {rupiah(MIN_ANGGARAN)} per hari. Nilai saat ini:{" "}
                {anggaranTeks ? rupiah(bacaRupiah(anggaranTeks)) : "—"}.
              </p>
            </div>
            {galatAnggaran && (
              <p
                role="alert"
                className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
              >
                {galatAnggaran}
              </p>
            )}
            <DialogFooter className="-mx-6 -mb-6 mt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogAnggaran(false)}
                disabled={ubahAnggaran.isPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={ubahAnggaran.isPending}>
                {ubahAnggaran.isPending ? "Menyimpan…" : "Simpan anggaran"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Halaman>
  );
}
