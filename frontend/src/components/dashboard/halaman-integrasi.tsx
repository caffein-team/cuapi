"use client";

import { Check, Megaphone, RefreshCw, TriangleAlert } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useHentikanIklan, useHubungkan, useIntegrasi, usePasangIklan, usePutuskanPlatform, useSinkronkan } from "@/lib/api/hooks";
import { angka, bacaRupiah, rupiah } from "@/lib/format";
import { API_URL } from "@/lib/konfigurasi";
import type { DataIntegrasi, IdPlatform, Platform } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { Halaman } from "./halaman";
import { Berdampingan, Isi, JudulKartu, Kartu } from "./kartu";

const MINIMAL_HARIAN = 10_000;

const IZIN = {
  marketplace: ["Membaca pesanan dan penjualan", "Membaca biaya marketplace", "Membaca biaya iklan di dalam marketplace"],
  media: ["Membaca biaya, klik, dan tayangan", "Membuat iklan setelah Anda setuju", "Menghentikan iklan yang dipasang dari Cuapi"],
};

type JenisDialog = { jenis: "hubungkan" | "putuskan"; id: IdPlatform } | { jenis: "pasang" };

const galat = (e: Error) => toast.error(e.message);

function BarisPlatform({ platform, buka }: { platform: Platform; buka: (d: JenisDialog) => void }) {
  const sinkronkan = useSinkronkan();
  const { id, nama } = platform;
  return (
    <li data-platform={id} className="flex flex-wrap items-center gap-3 border-t py-4">
      <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted font-bold">
        {platform.singkatan}
      </span>
      <span className="flex min-w-0 flex-[1_1_170px] flex-col">
        <span className="font-semibold">{nama}</span>
        <span className="text-sm leading-5 text-muted-foreground">
          {platform.terhubung ? `Sinkron terakhir ${platform.sinkronTerakhir}` : platform.isi}
        </span>
      </span>
      {platform.terhubung ? (
        <span className="inline-flex items-center gap-2">
          <Badge variant="untung">Terhubung</Badge>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Sinkronkan ${nama}`}
            title={`Sinkronkan ${nama}`}
            disabled={sinkronkan.isPending}
            onClick={() => sinkronkan.mutate(id, { onSuccess: () => toast.success(`Data ${nama} sudah diperbarui.`), onError: galat })}
          >
            <RefreshCw aria-hidden="true" className={cn(sinkronkan.isPending && "animate-spin")} />
          </Button>
          <Button type="button" variant="outline" aria-label={`Putuskan ${nama}`} onClick={() => buka({ jenis: "putuskan", id })}>
            Putuskan
          </Button>
        </span>
      ) : (
        <Button type="button" aria-label={`Hubungkan ${nama}`} onClick={() => buka({ jenis: "hubungkan", id })}>
          Hubungkan
        </Button>
      )}
    </li>
  );
}

function Rincian({ data }: { data: [string, string][] }) {
  return (
    <dl>
      {data.map(([nama, nilai]) => (
        <div key={nama} className="flex justify-between gap-3 border-t py-2.5">
          <dt className="text-muted-foreground">{nama}</dt>
          <dd className="text-right font-semibold">{nilai}</dd>
        </div>
      ))}
    </dl>
  );
}

function IsiIntegrasi({ data }: { data: DataIntegrasi }) {
  const idForm = useId();
  const media = data.platform.filter((p) => p.jenis === "media");
  const [dialog, setDialog] = useState<JenisDialog | null>(null);
  const [terbuka, setTerbuka] = useState(false);
  const asal = useRef<HTMLElement | null>(null);

  const [produkId, setProdukId] = useState(data.produk[0].id);
  const [hari, setHari] = useState(7);
  const [mediaPilihan, setMediaPilihan] = useState(() => media.find((m) => m.terhubung)?.id ?? null);
  const [anggaran, setAnggaran] = useState("50.000");
  const [diperiksa, setDiperiksa] = useState(false);

  const hubungkan = useHubungkan();
  const putuskan = usePutuskanPlatform();
  const pasang = usePasangIklan();
  const hentikan = useHentikanIklan();

  const produk = data.produk.find((p) => p.id === produkId) ?? data.produk[0];
  const mediaAktif = media.find((m) => m.id === mediaPilihan && m.terhubung) ?? media.find((m) => m.terhubung);
  const perHari = bacaRupiah(anggaran);
  const total = perHari * hari;
  const rugi = produk.iklanPerPesanan > produk.sisaPerUnit;
  const salah = !mediaAktif
    ? "Hubungkan minimal satu media iklan dulu."
    : perHari < MINIMAL_HARIAN
      ? `Isi anggaran minimal ${rupiah(MINIMAL_HARIAN)} per hari.`
      : "";
  const pesanSalah = diperiksa ? salah : "";

  // Isi dialog tetap ada saat animasi menutup berjalan, jadi status buka dipisah.
  const buka = (d: JenisDialog) => {
    asal.current = document.activeElement as HTMLElement | null;
    setDialog(d);
    setTerbuka(true);
  };
  const tutup = () => setTerbuka(false);
  const kembalikanFokus = (e: Event) => {
    e.preventDefault();
    if (asal.current?.isConnected) return asal.current.focus();
    if (dialog && dialog.jenis !== "pasang")
      document.querySelector<HTMLElement>(`[data-platform="${dialog.id}"] button:last-of-type`)?.focus();
  };

  const ajukan = (e: FormEvent) => {
    e.preventDefault();
    setDiperiksa(true);
    if (!salah) buka({ jenis: "pasang" });
  };

  const platform = dialog && dialog.jenis !== "pasang" ? data.platform.find((p) => p.id === dialog.id) : undefined;

  return (
    <>
      <Berdampingan className="lebar:items-start">
        {(["marketplace", "media"] as const).map((jenis) => (
          <Kartu key={jenis} className="lebar:flex-1">
            <JudulKartu
              judul={jenis === "media" ? "Media iklan" : "Marketplace"}
              keterangan={jenis === "media" ? "Biaya, klik, dan pemasangan iklan" : "Penjualan, biaya, dan iklan di dalam marketplace"}
            />
            <ul>
              {data.platform.filter((p) => p.jenis === jenis).map((p) => (
                <BarisPlatform key={p.id} platform={p} buka={buka} />
              ))}
            </ul>
          </Kartu>
        ))}
      </Berdampingan>

      <Berdampingan className="lebar:items-start">
        <Kartu className="lebar:flex-7">
          <form noValidate onSubmit={ajukan} className="flex flex-col gap-4">
            <JudulKartu judul="Pasang iklan" keterangan="Pilih produk dan media, tentukan anggaran, lalu pasang dari sini." />
            <div className="grid gap-4 lebar:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${idForm}-produk`}>Produk</Label>
                <NativeSelect id={`${idForm}-produk`} value={produkId} onChange={(e) => setProdukId(e.target.value)}>
                  {data.produk.map((p) => (
                    <NativeSelectOption key={p.id} value={p.id}>{p.nama}</NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${idForm}-hari`}>Lama tayang</Label>
                <NativeSelect id={`${idForm}-hari`} value={hari} onChange={(e) => setHari(Number(e.target.value))}>
                  {[7, 14, 30].map((n) => (
                    <NativeSelectOption key={n} value={n}>{n} hari</NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
            </div>
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-sm font-medium">Media iklan</legend>
              <div className="flex flex-wrap gap-2">
                {media.map((m) => {
                  const dipilih = m.id === mediaAktif?.id;
                  return (
                    <Button
                      key={m.id}
                      type="button"
                      variant="outline"
                      aria-pressed={dipilih}
                      className={cn(dipilih ? "border-primary bg-accent text-primary hover:bg-accent" : !m.terhubung && "text-muted-foreground")}
                      onClick={() => (m.terhubung ? setMediaPilihan(m.id) : buka({ jenis: "hubungkan", id: m.id }))}
                    >
                      {m.nama}
                      {!m.terhubung && ", hubungkan dulu"}
                    </Button>
                  );
                })}
              </div>
            </fieldset>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${idForm}-anggaran`}>Anggaran per hari</Label>
              <Input
                id={`${idForm}-anggaran`}
                inputMode="numeric"
                value={anggaran}
                aria-invalid={Boolean(pesanSalah)}
                aria-describedby={`${idForm}-pesan`}
                onChange={(e) => setAnggaran(e.target.value)}
              />
              <p id={`${idForm}-pesan`} role="status" className={cn("min-h-5 text-sm leading-5", pesanSalah ? "text-destructive" : "text-muted-foreground")}>
                {pesanSalah || `Minimal ${rupiah(MINIMAL_HARIAN)}. Contoh: 50.000`}
              </p>
            </div>
            <div>
              <Button type="submit">
                <Megaphone aria-hidden="true" />
                Pasang iklan
              </Button>
            </div>
          </form>
        </Kartu>
        <Kartu className="lebar:flex-5">
          <JudulKartu judul="Sebelum dipasang" keterangan="Hitungan dari sisa per unit sebelum iklan" />
          <Rincian
            data={[
              ["Total anggaran", rupiah(total)],
              ["Sisa per unit sebelum iklan", rupiah(produk.sisaPerUnit)],
              ["Minimal terjual supaya balik modal", `${angka(Math.ceil(total / produk.sisaPerUnit))} unit`],
            ]}
          />
          {rugi ? (
            <div className="flex gap-2.5 rounded-lg bg-rugi-lembut p-3 text-destructive">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
              <p>
                {produk.nama} sedang rugi. Iklannya rata-rata {rupiah(produk.iklanPerPesanan)} per pesanan, melebihi sisa{" "}
                {rupiah(produk.sisaPerUnit)}. Turunkan biaya iklan dulu sebelum menambah.
              </p>
            </div>
          ) : (
            <p className="rounded-lg bg-accent p-3 text-primary">
              Iklan {produk.nama} rata-rata {rupiah(produk.iklanPerPesanan)} per pesanan, masih di bawah sisa {rupiah(produk.sisaPerUnit)}.
            </p>
          )}
        </Kartu>
      </Berdampingan>

      <Kartu>
        <JudulKartu judul="Iklan yang dipasang" keterangan="Iklan yang Anda pasang dari Cuapi" />
        {data.kampanye.length === 0 ? (
          <p className="rounded-lg border border-dashed border-input p-5 text-center text-muted-foreground">
            Belum ada iklan. Isi formulir Pasang iklan untuk memulai.
          </p>
        ) : (
          <ul>
            {data.kampanye.map((k) => {
              const nama = `${k.produk} di ${k.media}`;
              return (
                <li key={k.id} className="flex flex-wrap items-center gap-3 border-t py-3.5">
                  <span className="flex min-w-0 flex-[1_1_220px] flex-col">
                    <span className="font-semibold">{nama}</span>
                    <span className="text-muted-foreground">
                      {rupiah(k.anggaranPerHari)} per hari, {k.hari} hari, total {rupiah(k.anggaranPerHari * k.hari)}
                    </span>
                  </span>
                  {k.status === "ditinjau" ? (
                    <span className="inline-flex items-center gap-2">
                      <Badge variant="awas">Menunggu tinjauan media</Badge>
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={`Hentikan iklan ${nama}`}
                        disabled={hentikan.isPending}
                        onClick={() => hentikan.mutate(k.id, { onSuccess: () => toast.success(`Iklan ${nama} dihentikan.`), onError: galat })}
                      >
                        Hentikan
                      </Button>
                    </span>
                  ) : (
                    <Badge variant="netral">Dihentikan</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Kartu>

      <Dialog open={terbuka} onOpenChange={(o) => !o && !hubungkan.isPending && tutup()}>
        <DialogContent showCloseButton={false} onCloseAutoFocus={kembalikanFokus} className="text-[15px] leading-[22px]">
          {platform && dialog?.jenis === "hubungkan" && (
            <>
              <DialogTitle>{hubungkan.isPending ? "Menghubungkan…" : `Hubungkan ${platform.nama}`}</DialogTitle>
              <DialogDescription role={hubungkan.isPending ? "status" : undefined} className="text-[15px]">
                {hubungkan.isPending ? `Mengambil data ${platform.nama}. Mohon tunggu sebentar.` : "Cuapi meminta izin berikut:"}
              </DialogDescription>
              {!hubungkan.isPending && (
                <>
                  <ul className="flex flex-col gap-2">
                    {IZIN[platform.jenis].map((izin) => (
                      <li key={izin} className="flex gap-2">
                        <Check aria-hidden="true" className="mt-[3px] size-4 shrink-0 text-primary" />
                        {izin}
                      </li>
                    ))}
                  </ul>
                  <p className="rounded-lg bg-muted p-3 text-sm leading-5">
                    Di aplikasi, Anda masuk lewat halaman resmi {platform.nama}. Cuapi tidak melihat kata sandi Anda.
                    {!API_URL && " Prototipe ini hanya menyimulasikannya."}
                  </p>
                  <div className="flex flex-wrap gap-2 *:flex-auto">
                    <Button
                      type="button"
                      onClick={() =>
                        hubungkan.mutate(platform.id, {
                          onSuccess: () => {
                            tutup();
                            toast.success(`${platform.nama} terhubung. Data berikutnya masuk otomatis.`);
                          },
                          onError: galat,
                        })
                      }
                    >
                      Izinkan akses
                    </Button>
                    <Button type="button" variant="outline" onClick={tutup}>Batal</Button>
                  </div>
                </>
              )}
            </>
          )}
          {platform && dialog?.jenis === "putuskan" && (
            <>
              <DialogTitle>Putuskan {platform.nama}?</DialogTitle>
              <DialogDescription className="text-[15px]">
                Data baru tidak masuk lagi. Data yang sudah ada tetap tersimpan, dan Anda bisa menghubungkannya lagi kapan saja.
              </DialogDescription>
              <div className="flex flex-wrap gap-2 *:flex-auto">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={putuskan.isPending}
                  onClick={() =>
                    putuskan.mutate(platform.id, {
                      onSuccess: () => {
                        tutup();
                        toast.success(`${platform.nama} diputuskan.`);
                      },
                      onError: galat,
                    })
                  }
                >
                  Putuskan
                </Button>
                <Button type="button" variant="outline" onClick={tutup}>Batal</Button>
              </div>
            </>
          )}
          {dialog?.jenis === "pasang" && mediaAktif && (
            <>
              <DialogTitle>Pasang iklan ini?</DialogTitle>
              <Rincian
                data={[
                  ["Produk", produk.nama],
                  ["Media", mediaAktif.nama],
                  ["Anggaran", `${rupiah(perHari)} per hari, ${hari} hari`],
                  ["Total", rupiah(total)],
                ]}
              />
              <DialogDescription className="rounded-lg bg-muted p-3 text-foreground">
                {API_URL
                  ? `Biaya iklan ditagih langsung oleh ${mediaAktif.nama}.`
                  : "Ini simulasi. Tidak ada iklan yang tayang dan tidak ada biaya yang ditagih."}
              </DialogDescription>
              <div className="flex flex-wrap gap-2 *:flex-auto">
                <Button
                  type="button"
                  disabled={pasang.isPending}
                  onClick={() =>
                    pasang.mutate(
                      { produkId: produk.id, mediaId: mediaAktif.id, anggaranPerHari: perHari, hari },
                      {
                        onSuccess: () => {
                          tutup();
                          setDiperiksa(false);
                          toast.success(`Iklan ${produk.nama} di ${mediaAktif.nama} dipasang dan menunggu tinjauan media.`);
                        },
                        onError: galat,
                      },
                    )
                  }
                >
                  Ya, pasang iklan
                </Button>
                <Button type="button" variant="outline" onClick={tutup}>Batal</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function HalamanIntegrasi() {
  const kueri = useIntegrasi();
  return (
    <Halaman judul="Integrasi" keterangan="Hubungkan toko dan media iklan sekali. Data masuk otomatis tanpa impor berkas.">
      <Isi kueri={kueri}>{(data) => <IsiIntegrasi data={data} />}</Isi>
    </Halaman>
  );
}
