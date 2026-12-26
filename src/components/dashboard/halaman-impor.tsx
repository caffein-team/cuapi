"use client";

import { LoaderCircle, Upload } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { Tabel } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useImpor, useIntegrasi, useSimpanHpp, useUnggahLaporan } from "@/lib/api/hooks";
import { bacaRupiah, rupiah } from "@/lib/format";
import { API_URL } from "@/lib/konfigurasi";
import type { DataImpor } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { Halaman } from "./halaman";
import { Berdampingan, Isi, JudulKartu, Kartu, Peringatan } from "./kartu";

const MAKS_MB = 10;
const MARKETPLACE = ["Shopee", "Tokopedia", "TikTok Shop"];

const berkasContoh = (benar: boolean) =>
  new File(
    [benar ? "ID Pesanan,Produk,Jumlah,Harga\n2606-0001,Kaos polos,1,100000\n" : "Produk,Jumlah,Harga\nKaos polos,1,100000\n"],
    benar ? "penjualan-contoh.csv" : "penjualan-bermasalah.csv",
    { type: "text/csv" },
  );

function periksaBerkas(berkas: File) {
  if (!/\.(csv|xlsx)$/i.test(berkas.name)) return `${berkas.name} bukan CSV atau XLSX. Pilih berkas lain.`;
  if (berkas.size > MAKS_MB * 1024 * 1024) return `Ukuran ${berkas.name} lebih dari ${MAKS_MB} MB. Bagi laporannya menurut periode.`;
  return "";
}

function UnggahLaporan() {
  const id = useId();
  const pilihan = useRef<HTMLInputElement>(null);
  const [sumber, setSumber] = useState("TikTok Shop");
  const [langkah, setLangkah] = useState<"tutup" | "pilih" | "proses">("tutup");
  const [ditolak, setDitolak] = useState("");
  const [seret, setSeret] = useState(false);
  const unggah = useUnggahLaporan();

  const mulai = () => {
    unggah.reset();
    setDitolak("");
    setLangkah("pilih");
  };
  const kirim = (berkas: File | undefined) => {
    if (!berkas) return;
    const alasan = periksaBerkas(berkas);
    unggah.reset();
    setDitolak(alasan);
    setLangkah("proses");
    if (!alasan) unggah.mutate({ berkas, marketplace: sumber });
  };
  const gagal = ditolak || unggah.error?.message;

  return (
    <Kartu className="lebar:flex-740">
      <JudulKartu judul="Unggah laporan" keterangan="Impor laporan penjualan atau biaya iklan." />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-sumber`}>Sumber marketplace</Label>
        <NativeSelect id={`${id}-sumber`} value={sumber} onChange={(e) => setSumber(e.target.value)}>
          {MARKETPLACE.map((m) => (
            <NativeSelectOption key={m} value={m}>{m}</NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setSeret(true);
        }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSeret(false);
          kirim(e.dataTransfer.files[0]);
        }}
        className={cn("flex flex-col items-center gap-2 rounded-lg border border-dashed border-input p-4 text-center", seret ? "bg-accent" : "bg-muted")}
      >
        <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
          <Upload className="size-4" />
        </span>
        <p className="font-semibold">Seret laporan ke sini</p>
        <p className="text-xs leading-4 text-muted-foreground">CSV atau XLSX · maks. {MAKS_MB} MB</p>
        <Button type="button" variant="outline" onClick={API_URL ? () => pilihan.current?.click() : mulai}>Pilih berkas</Button>
        <input
          ref={pilihan}
          type="file"
          accept=".csv,.xlsx"
          tabIndex={-1}
          aria-label="Berkas laporan"
          className="hidden"
          onChange={(e) => {
            kirim(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <Dialog open={langkah !== "tutup"} onOpenChange={(o) => !o && !unggah.isPending && setLangkah("tutup")}>
        <DialogContent showCloseButton={false} className="text-[15px] leading-[22px] sm:max-w-[360px]">
          {langkah === "pilih" ? (
            <>
              <DialogTitle>Belum ada berkas</DialogTitle>
              <DialogDescription className="text-[15px]">
                Pilih CSV atau XLSX untuk diimpor, atau gunakan salah satu berkas contoh untuk mencoba alurnya.
              </DialogDescription>
              <div className="flex flex-col gap-2">
                <Button type="button" onClick={() => pilihan.current?.click()}>Pilih dari perangkat</Button>
                <Button type="button" variant="outline" onClick={() => kirim(berkasContoh(true))}>Gunakan CSV valid</Button>
                <Button type="button" variant="outline" onClick={() => kirim(berkasContoh(false))}>Coba CSV bermasalah</Button>
                <Button type="button" variant="ghost" onClick={() => setLangkah("tutup")}>Batal</Button>
              </div>
            </>
          ) : gagal ? (
            <>
              <DialogTitle className="text-destructive">Berkas gagal diimpor</DialogTitle>
              <DialogDescription role="alert" className="text-[15px]">{gagal}</DialogDescription>
              <div className="flex flex-col gap-2">
                <Button type="button" onClick={API_URL ? () => pilihan.current?.click() : mulai}>Pilih berkas lain</Button>
                <Button type="button" variant="outline" onClick={() => setLangkah("tutup")}>Tutup</Button>
              </div>
            </>
          ) : unggah.isSuccess ? (
            <>
              <DialogTitle className="text-primary">Laporan berhasil diimpor</DialogTitle>
              <DialogDescription role="status" className="text-[15px]">
                {unggah.variables.berkas.name} sekarang tercantum di Status laporan.
              </DialogDescription>
              <Button type="button" onClick={() => setLangkah("tutup")}>Kembali ke Impor Data</Button>
            </>
          ) : (
            <>
              <DialogTitle>Memeriksa berkas…</DialogTitle>
              <DialogDescription role="status" className="text-[15px]">
                Cuapi sedang memeriksa format dan kolom. Mohon tunggu sebentar.
              </DialogDescription>
              <LoaderCircle aria-hidden="true" className="size-6 animate-spin text-primary" />
            </>
          )}
        </DialogContent>
      </Dialog>
    </Kartu>
  );
}

function IsiHpp({ produk }: { produk: DataImpor["produk"] }) {
  const id = useId();
  const [hpp, setHpp] = useState(rupiah(produk.hpp));
  const [info, setInfo] = useState<{ teks: string; salah: boolean } | null>(null);
  const simpan = useSimpanHpp();

  const kirim = (e: FormEvent) => {
    e.preventDefault();
    const nilai = bacaRupiah(hpp);
    if (nilai <= 0) return setInfo({ teks: "Isi dengan angka lebih dari 0, misalnya 55.000.", salah: true });
    simpan.mutate(
      { produkId: produk.id, hpp: nilai },
      {
        onSuccess: () => {
          setHpp(rupiah(nilai));
          setInfo({ teks: `HPP ${produk.nama} tersimpan: ${rupiah(nilai)}`, salah: false });
        },
        onError: (galat) => setInfo({ teks: galat.message, salah: true }),
      },
    );
  };

  return (
    <Kartu className="lebar:flex-380">
      <form noValidate onSubmit={kirim} className="flex flex-col gap-4">
        <JudulKartu judul="Isi HPP" keterangan="Harga pokok penjualan per unit." />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-produk`}>Produk</Label>
          <Input id={`${id}-produk`} value={produk.nama} readOnly className="bg-muted" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-hpp`}>HPP per unit</Label>
          <Input
            id={`${id}-hpp`}
            inputMode="numeric"
            value={hpp}
            aria-invalid={info?.salah ?? false}
            aria-describedby={`${id}-pesan`}
            onChange={(e) => {
              setHpp(e.target.value);
              setInfo(null);
            }}
          />
          <p
            id={`${id}-pesan`}
            role="status"
            className={cn("min-h-5 text-sm leading-5", !info ? "text-muted-foreground" : info.salah ? "text-destructive" : "text-primary")}
          >
            {info?.teks ?? "Contoh: 55.000"}
          </p>
        </div>
        <div>
          <Button type="submit" disabled={simpan.isPending}>Simpan HPP</Button>
        </div>
      </form>
    </Kartu>
  );
}

export function HalamanImpor() {
  const kueri = useImpor();
  const belum = useIntegrasi().data?.platform.find((p) => p.jenis === "marketplace" && !p.terhubung);
  return (
    <Halaman judul="Impor Data" keterangan="Untuk marketplace yang belum terhubung, dan untuk mengisi HPP.">
      <Isi kueri={kueri}>
        {(data) => (
          <>
            <Berdampingan className="lebar:items-start">
              <UnggahLaporan />
              <IsiHpp produk={data.produk} />
            </Berdampingan>
            {belum && (
              <Peringatan
                jenis="awas"
                judul={`${belum.nama} belum terhubung`}
                keterangan="Hubungkan supaya data masuk otomatis, atau unggah laporannya di sini."
                tujuan="/dashboard/integrasi"
                aksi="Buka Integrasi"
              />
            )}
            <Kartu>
              <JudulKartu judul="Status laporan" keterangan="Riwayat impor dari marketplace" />
              <Tabel
                label="Status laporan"
                baris={data.laporan}
                kunci={(l) => l.id}
                kolom={[
                  { judul: "Laporan", isi: (l) => <span className="[overflow-wrap:anywhere]">{l.berkas}</span> },
                  { judul: "Marketplace", isi: (l) => l.marketplace },
                  { judul: "Tanggal", isi: (l) => l.tanggal ?? "Belum diunggah" },
                  {
                    judul: "Status",
                    isi: (l) => (l.status === "selesai" ? <Badge variant="untung">Selesai</Badge> : <Badge variant="awas">Menunggu berkas</Badge>),
                  },
                ]}
              />
            </Kartu>
          </>
        )}
      </Isi>
    </Halaman>
  );
}
