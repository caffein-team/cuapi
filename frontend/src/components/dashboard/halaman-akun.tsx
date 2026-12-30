"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Plug, RefreshCw, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem } from "@/components/ui/select";
import { api } from "@/lib/api/klien";
import { useAkun } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { angka, kali, rupiah, waktu, waktuRelatif } from "@/lib/format";
import type { AkunIklan, LogSinkron, Platform } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Kosong, Memuat } from "./kartu";
import { PlatformBadge, PLATFORM_META } from "./platform";
import { TanpaIzin } from "./tanpa-izin";

type FormAkun = {
  platform: Platform;
  name: string;
  externalAccountId: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: string;
  currency: string;
  timezone: string;
  status: "active" | "disconnected";
};

const FORM_KOSONG: FormAkun = {
  platform: "meta",
  name: "",
  externalAccountId: "",
  accessToken: "",
  refreshToken: "",
  tokenExpiresAt: "",
  currency: "IDR",
  timezone: "Asia/Jakarta",
  status: "active",
};

function formDariAkun(a: AkunIklan): FormAkun {
  return {
    platform: a.platform,
    name: a.name,
    externalAccountId: a.externalAccountId,
    accessToken: "",
    refreshToken: "",
    tokenExpiresAt: a.tokenExpiresAt ? a.tokenExpiresAt.slice(0, 10) : "",
    currency: a.currency,
    timezone: a.timezone,
    status: a.status === "disconnected" ? "disconnected" : "active",
  };
}

function Bidang({
  id,
  label,
  petunjuk,
  children,
}: {
  id: string;
  label: string;
  petunjuk?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {petunjuk && (
        <p id={`${id}-petunjuk`} className="text-[13px] leading-5 text-muted-foreground">
          {petunjuk}
        </p>
      )}
    </div>
  );
}

import { NavigasiBagian } from "./navigasi-bagian";

const KOLOM_LOG: Kolom<LogSinkron>[] = [
  {
    judul: "Waktu",
    nilai: (l) => l.createdAt,
    isi: (l) => (
      <span className="flex flex-col">
        <span className="font-medium" title={waktu(l.createdAt)}>
          {waktuRelatif(l.createdAt)}
        </span>
        <span className="text-[13px] leading-5 font-normal text-muted-foreground">
          {l.source === "live" ? "Live" : "Demo"}
        </span>
      </span>
    ),
  },
  {
    judul: "Akun",
    nilai: (l) => l.accountName,
    isi: (l) => (
      <span className="flex flex-col gap-1">
        <span className="font-semibold">{l.accountName}</span>
        <PlatformBadge platform={l.platform} />
      </span>
    ),
  },
  {
    judul: "Pesan",
    nilai: (l) => l.message,
    isi: (l) => <span className="text-sm leading-5 text-muted-foreground">{l.message}</span>,
  },
  {
    judul: "Hasil",
    lebarMinimum: 710,
    nilai: (l) => l.metricsCount,
    isi: (l) => (
      <span className="whitespace-nowrap">
        {angka(l.campaignsCount)} kampanye · {angka(l.metricsCount)} baris
      </span>
    ),
    kanan: true,
  },
];

export function HalamanAkun({ log = false }: { log?: boolean }) {
  const { boleh } = useAuth();
  const klien = useQueryClient();
  const kueri = useAkun();
  const [dialogBuka, setDialogBuka] = useState(false);
  const [diedit, setDiedit] = useState<AkunIklan | null>(null);
  const [form, setForm] = useState<FormAkun>(FORM_KOSONG);
  const [galatForm, setGalatForm] = useState<string | null>(null);
  const [akanDihapus, setAkanDihapus] = useState<AkunIklan | null>(null);

  const bolehKelola = boleh("accounts:manage");
  const bolehSync = boleh("campaigns:sync");

  const segarkanSemua = () => {
    void klien.invalidateQueries({ queryKey: ["akun"] });
    void klien.invalidateQueries({ queryKey: ["ringkasan"] });
    void klien.invalidateQueries({ queryKey: ["kampanye"] });
    void klien.invalidateQueries({ queryKey: ["kampanye-detail"] });
    void klien.invalidateQueries({ queryKey: ["crm"] });
  };

  const syncSemua = useMutation({
    mutationFn: () => api.akun.syncAll(),
    onSuccess: (hasil) => {
      const berhasil = hasil.results.filter((r) => r.ok).length;
      const gagal = hasil.results.length - berhasil;
      if (gagal > 0) toast.warning(`${berhasil} akun tersinkron, ${gagal} gagal. Lihat log sinkronisasi.`);
      else toast.success(`${berhasil} akun berhasil disinkronkan.`);
      segarkanSemua();
    },
    onError: (err) => toast.error(err.message),
  });

  const syncSatu = useMutation({
    mutationFn: (id: number) => api.akun.sync(id),
    onSuccess: (res) => {
      toast.success(res.result.message);
      segarkanSemua();
    },
    onError: (err) => toast.error(err.message),
  });

  const simpan = useMutation({
    mutationFn: (v: { id: number | null; data: Record<string, unknown> }) =>
      v.id ? api.akun.update(v.id, v.data) : api.akun.create(v.data as never),
    onSuccess: (_res, v) => {
      toast.success(v.id ? "Akun iklan berhasil diperbarui." : "Akun iklan berhasil ditambahkan.");
      setDialogBuka(false);
      setDiedit(null);
      segarkanSemua();
    },
    onError: (err) => setGalatForm(err.message),
  });

  const hapus = useMutation({
    mutationFn: (id: number) => api.akun.remove(id),
    onSuccess: () => {
      toast.success("Akun iklan dihapus.");
      setAkanDihapus(null);
      segarkanSemua();
    },
    onError: (err) => toast.error(err.message),
  });

  if (!boleh("accounts:view")) {
    return (
      <Halaman judul="Akun Iklan" keterangan="Kelola akun Meta Ads, Google Ads, dan TikTok Ads milik perusahaan.">
        <TanpaIzin izin="accounts:view" />
      </Halaman>
    );
  }

  const bukaTambah = () => {
    setDiedit(null);
    setForm(FORM_KOSONG);
    setGalatForm(null);
    setDialogBuka(true);
  };

  const bukaUbah = (a: AkunIklan) => {
    setDiedit(a);
    setForm(formDariAkun(a));
    setGalatForm(null);
    setDialogBuka(true);
  };

  const kirimForm = (e: FormEvent) => {
    e.preventDefault();
    setGalatForm(null);
    const data: Record<string, unknown> = {
      name: form.name.trim(),
      externalAccountId: form.externalAccountId.trim(),
      currency: form.currency.trim().toUpperCase() || "IDR",
      timezone: form.timezone.trim() || "Asia/Jakarta",
    };
    if (form.accessToken.trim()) data.accessToken = form.accessToken.trim();
    if (form.refreshToken.trim()) data.refreshToken = form.refreshToken.trim();
    if (form.tokenExpiresAt.trim()) data.tokenExpiresAt = form.tokenExpiresAt.trim();
    if (!diedit) data.platform = form.platform;
    else data.status = form.status;
    simpan.mutate({ id: diedit?.id ?? null, data });
  };

  const data = kueri.data;

  const status = (a: AkunIklan) => (a.status === "active" ? "Aktif" : "Terputus");
  const kolom: Kolom<AkunIklan>[] = [
    {
      judul: "Akun iklan",
      nilai: (a) => a.name,
      isi: (a) => (
        <div>
          <div className="font-medium">{a.name}</div>
          <div className="text-xs text-muted-foreground">{a.externalAccountId}</div>
        </div>
      ),
    },
    { judul: "Platform", nilai: (a) => a.platform, isi: (a) => <PlatformBadge platform={a.platform} /> },
    {
      judul: "Status",
      nilai: status,
      isi: (a) => <Badge variant={a.status === "active" ? "untung" : "netral"}>{status(a)}</Badge>,
    },
    {
      judul: "Kampanye",
      lebarMinimum: 720,
      nilai: (a) => a.campaignCount,
      isi: (a) => (
        <span>
          {a.campaignCount} ({a.activeCampaigns} aktif)
        </span>
      ),
    },
    { judul: "Belanja 30 hari", lebarMinimum: 860, kanan: true, nilai: (a) => a.spend30, isi: (a) => rupiah(a.spend30) },
    { judul: "ROAS 30 hari", lebarMinimum: 990, kanan: true, nilai: (a) => a.roas30, isi: (a) => kali(a.roas30) },
    {
      judul: "Nilai konversi 30 hari",
      tersembunyi: true,
      kanan: true,
      nilai: (a) => a.revenue30,
      isi: (a) => rupiah(a.revenue30),
    },
    {
      judul: "Sinkron terakhir",
      lebarMinimum: 1120,
      nilai: (a) => a.lastSyncedAt ?? "",
      isi: (a) => (a.lastSyncedAt ? waktuRelatif(a.lastSyncedAt) : "Belum pernah"),
    },
    { judul: "Konfigurasi", tersembunyi: true, isi: (a) => [a.currency, a.timezone, a.source].join(" · ") },
    {
      judul: "Token",
      tersembunyi: true,
      isi: (a) => (
        <div className="text-xs">
          Akses: {a.accessTokenMasked || "—"}
          <br />
          Refresh: {a.refreshTokenMasked || "—"}
        </div>
      ),
    },
  ];
  if (bolehSync || bolehKelola)
    kolom.push({
      judul: "Aksi",
      kanan: true,
      isi: (a) => (
        <span className="inline-flex gap-1">
          {bolehSync && (
            <Button
              variant="ghost"
              size="icon-sm"
              title="Sinkronkan"
              aria-label={"Sinkronkan " + a.name}
              onClick={() => syncSatu.mutate(a.id)}
              disabled={syncSatu.isPending || syncSemua.isPending}
            >
              <RefreshCw className={cn(syncSatu.isPending && syncSatu.variables === a.id && "animate-spin")} />
            </Button>
          )}
          {bolehKelola && (
            <>
              <Button variant="ghost" size="icon-sm" title="Ubah" aria-label={"Ubah " + a.name} onClick={() => bukaUbah(a)}>
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Hapus"
                aria-label={"Hapus " + a.name}
                onClick={() => setAkanDihapus(a)}
              >
                <Trash2 className="text-destructive" />
              </Button>
            </>
          )}
        </span>
      ),
    });
  return (
    <Halaman
      judul={log ? "Riwayat sinkronisasi" : "Akun iklan"}
      keterangan={
        log ? "12 sinkronisasi terakhir dari akun iklan Anda." : "Kelola koneksi Meta Ads, Google Ads, dan TikTok Ads."
      }
      aksi={
        !log && (
          <>
            {data?.mode === "demo" && (
              <Badge variant="netral" title="ADS_MODE=demo: sinkronisasi memakai generator metrik demo.">
                Mode demo
              </Badge>
            )}
            {bolehSync && (
              <Button
                variant="outline"
                onClick={() => syncSemua.mutate()}
                disabled={syncSemua.isPending || !data?.accounts.length}
              >
                <RefreshCw aria-hidden="true" className={cn(syncSemua.isPending && "animate-spin")} />
                {syncSemua.isPending ? "Menyinkronkan…" : "Sinkronkan semua"}
              </Button>
            )}
            {bolehKelola && (
              <Button onClick={bukaTambah}>
                <Plus aria-hidden="true" />
                Tambah akun
              </Button>
            )}
          </>
        )
      }
    >
      <NavigasiBagian grup="akun" />
      {kueri.isLoading && <Memuat kartu={1} />}
      {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {data &&
        (log ? (
          <Kartu>
            {" "}
            {data.syncLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada aktivitas sinkronisasi. Tekan Sinkronkan pada salah satu akun.
              </p>
            ) : (
              <DataTable
                label="Riwayat sinkronisasi"
                kolom={KOLOM_LOG}
                baris={data.syncLogs}
                kunci={(l) => String(l.id)}
                filter={[
                  { label: "platform", nilai: (l) => PLATFORM_META[l.platform].nama },
                  { label: "akun", nilai: (l) => l.accountName },
                ]}
              />
            )}
          </Kartu>
        ) : (
          <>
            {" "}
            {data.accounts.length === 0 ? (
              <Kosong
                ikon={<Plug className="size-5" />}
                judul="Belum ada akun iklan"
                keterangan="Tambahkan akun Meta Ads, Google Ads, atau TikTok Ads. Simpan token akses dan refresh token agar Cuapi dapat menarik kampanye serta metrik harian."
                aksi={
                  bolehKelola ? (
                    <Button onClick={bukaTambah}>
                      <Plus aria-hidden="true" />
                      Tambah akun pertama
                    </Button>
                  ) : (
                    <p className="text-sm text-muted-foreground">Minta admin perusahaan untuk menambahkan akun iklan.</p>
                  )
                }
              />
            ) : (
              <Kartu>
                <DataTable
                  label="Akun iklan"
                  kolom={kolom}
                  baris={data.accounts}
                  kunci={(a) => String(a.id)}
                  cari={(a) => a.externalAccountId}
                  filter={[
                    { label: "platform", nilai: (a) => PLATFORM_META[a.platform].nama },
                    { label: "status", nilai: status },
                  ]}
                  hapus={
                    bolehKelola
                      ? {
                          pesan: "Seluruh kampanye dan metrik milik akun terpilih ikut dihapus.",
                          jalankan: (a) => api.akun.remove(a.id),
                          segarkan: segarkanSemua,
                        }
                      : undefined
                  }
                />
              </Kartu>
            )}
          </>
        ))}

      <Dialog
        open={dialogBuka}
        onOpenChange={(buka) => {
          setDialogBuka(buka);
          if (!buka) {
            setDiedit(null);
            setGalatForm(null);
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{diedit ? "Ubah akun iklan" : "Tambah akun iklan"}</DialogTitle>
            <DialogDescription>
              {diedit
                ? "Biarkan kolom token kosong bila tidak ingin mengganti token yang tersimpan. Token dienkripsi AES-256-GCM di database."
                : "Token akses dipakai untuk menarik kampanye dan metrik. Token disimpan terenkripsi dan hanya ditampilkan dalam bentuk tersamar."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimForm} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Bidang id="akun-platform" label="Platform">
                <Select
                  id="akun-platform"
                  value={form.platform}
                  disabled={Boolean(diedit)}
                  onValueChange={(platform: Platform) => setForm({ ...form, platform })}
                >
                  <SelectItem value="meta">Meta Ads</SelectItem>
                  <SelectItem value="google">Google Ads</SelectItem>
                  <SelectItem value="tiktok">TikTok Ads</SelectItem>
                </Select>
              </Bidang>
              <Bidang id="akun-nama" label="Nama akun">
                <Input
                  id="akun-nama"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Meta Ads - Brand Utama"
                  required
                  maxLength={120}
                />
              </Bidang>
              <Bidang
                id="akun-external"
                label="ID akun iklan"
                petunjuk="Contoh: act_1234567890 (Meta), 123-456-7890 (Google), atau advertiser ID (TikTok)."
              >
                <Input
                  id="akun-external"
                  value={form.externalAccountId}
                  onChange={(e) => setForm({ ...form, externalAccountId: e.target.value })}
                  placeholder="act_1234567890"
                  required
                  maxLength={120}
                />
              </Bidang>
              <Bidang id="akun-mata-uang" label="Mata uang & zona waktu">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    aria-label="Mata uang"
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    placeholder="IDR"
                    maxLength={10}
                  />
                  <Input
                    aria-label="Zona waktu"
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    placeholder="Asia/Jakarta"
                    maxLength={60}
                  />
                </div>
              </Bidang>
            </div>

            <Bidang
              id="akun-token"
              label="Access token"
              petunjuk={
                diedit
                  ? diedit.accessTokenMasked
                    ? `Tersimpan saat ini: ${diedit.accessTokenMasked}. Isi hanya jika ingin mengganti.`
                    : "Belum ada token tersimpan."
                  : "Opsional di mode demo. Di mode live, isi token akses dari platform iklan."
              }
            >
              <Input
                id="akun-token"
                type="password"
                autoComplete="off"
                value={form.accessToken}
                onChange={(e) => setForm({ ...form, accessToken: e.target.value })}
                placeholder={diedit ? "Biarkan kosong untuk mempertahankan token" : "Tempel access token di sini"}
              />
            </Bidang>

            <div className="grid gap-4 sm:grid-cols-2">
              <Bidang
                id="akun-refresh"
                label="Refresh token"
                petunjuk={
                  diedit && diedit.refreshTokenMasked
                    ? `Tersimpan: ${diedit.refreshTokenMasked}`
                    : "Opsional, untuk memperpanjang token otomatis."
                }
              >
                <Input
                  id="akun-refresh"
                  type="password"
                  autoComplete="off"
                  value={form.refreshToken}
                  onChange={(e) => setForm({ ...form, refreshToken: e.target.value })}
                  placeholder="Tempel refresh token"
                />
              </Bidang>
              <Bidang id="akun-kedaluwarsa" label="Token kedaluwarsa pada">
                <Input
                  id="akun-kedaluwarsa"
                  type="date"
                  value={form.tokenExpiresAt}
                  onChange={(e) => setForm({ ...form, tokenExpiresAt: e.target.value })}
                />
              </Bidang>
            </div>

            {diedit && (
              <Bidang id="akun-status" label="Status koneksi">
                <Select
                  id="akun-status"
                  value={form.status}
                  onValueChange={(status: "active" | "disconnected") => setForm({ ...form, status })}
                >
                  <SelectItem value="active">Aktif</SelectItem>
                  <SelectItem value="disconnected">Terputus</SelectItem>
                </Select>
              </Bidang>
            )}

            {galatForm && (
              <p
                role="alert"
                className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
              >
                {galatForm}
              </p>
            )}

            <DialogFooter className="-mx-6 -mb-6 mt-1">
              <Button type="button" variant="outline" onClick={() => setDialogBuka(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={simpan.isPending}>
                {simpan.isPending ? "Menyimpan…" : diedit ? "Simpan perubahan" : "Tambah akun"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(akanDihapus)} onOpenChange={(buka) => !buka && setAkanDihapus(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus akun iklan?</DialogTitle>
            <DialogDescription>
              Akun <strong className="font-semibold text-foreground">{akanDihapus?.name}</strong> beserta seluruh kampanye
              dan metriknya akan dihapus permanen dari workspace ini.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button variant="outline" onClick={() => setAkanDihapus(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={hapus.isPending}
              onClick={() => akanDihapus && hapus.mutate(akanDihapus.id)}
            >
              {hapus.isPending ? "Menghapus…" : "Ya, hapus akun"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Halaman>
  );
}
