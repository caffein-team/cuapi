"use client";

import { SignOutButton } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Tabel } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProfil, useSimpanProfil } from "@/lib/api/hooks";
import { adaClerk } from "@/lib/konfigurasi";
import type { Profil } from "@/lib/tipe";
import { Halaman } from "./halaman";
import { Berdampingan, Isi, JudulKartu, Kartu } from "./kartu";
import { inisial } from "./kerangka";

const ISIAN: { nama: keyof Profil; label: string; contoh: string; jenis: string; otomatis: string; wajib: boolean }[] = [
  { nama: "nama", label: "Nama lengkap", contoh: "Nama Anda", jenis: "text", otomatis: "name", wajib: true },
  { nama: "toko", label: "Nama toko", contoh: "Nama toko", jenis: "text", otomatis: "organization", wajib: true },
  { nama: "email", label: "Email", contoh: "nama@email.com", jenis: "email", otomatis: "email", wajib: true },
  { nama: "whatsapp", label: "Nomor WhatsApp", contoh: "08xx xxxx xxxx", jenis: "tel", otomatis: "tel", wajib: false },
];

function periksa(nama: keyof Profil, nilai: string) {
  const v = nilai.trim();
  if (nama === "nama") return v ? "" : "Isi nama lengkap.";
  if (nama === "toko") return v ? "" : "Isi nama toko.";
  if (nama === "email") return /^\S+@\S+\.\S+$/.test(v) ? "" : "Tulis email seperti nama@email.com.";
  return !v || /^(\+62|0)[\d\s-]{8,15}$/.test(v) ? "" : "Tulis nomor seperti 0812 3456 7890.";
}

const IZIN = [
  { nama: "Membaca laporan", perluSetuju: false },
  { nama: "Membuat usulan", perluSetuju: false },
  { nama: "Mengubah anggaran", perluSetuju: true },
  { nama: "Memasang iklan", perluSetuju: true },
];

function FormProfil({ awal }: { awal: Profil }) {
  const id = useId();
  const [nilai, setNilai] = useState(awal);
  const [galat, setGalat] = useState<Partial<Record<keyof Profil, string>>>({});
  const simpan = useSimpanProfil();

  const kirim = (e: FormEvent) => {
    e.preventDefault();
    const hasil = Object.fromEntries(ISIAN.map((i) => [i.nama, periksa(i.nama, nilai[i.nama])])) as Record<keyof Profil, string>;
    setGalat(hasil);
    const pertama = ISIAN.find((i) => hasil[i.nama]);
    if (pertama) document.getElementById(`${id}-${pertama.nama}`)?.focus();
    else simpan.mutate(nilai);
  };

  return (
    <Kartu className="lebar:flex-740">
      <form noValidate onSubmit={kirim} className="flex flex-col gap-4">
        <JudulKartu judul="Informasi akun" keterangan="Data ini tampil di sidebar dan laporan." />
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-full border bg-accent text-lg font-semibold text-primary">
            {inisial(awal.toko)}
          </span>
          <div>
            <p className="font-semibold">{awal.toko}</p>
            <p className="text-muted-foreground">Pemilik toko</p>
          </div>
        </div>
        <div className="grid gap-x-4 gap-y-2 lebar:grid-cols-2">
          {ISIAN.map((i) => (
            <div key={i.nama} className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={`${id}-${i.nama}`}>
                {i.label}
                {i.wajib && " (wajib)"}
              </Label>
              <Input
                id={`${id}-${i.nama}`}
                type={i.jenis}
                autoComplete={i.otomatis}
                placeholder={i.contoh}
                required={i.wajib}
                value={nilai[i.nama]}
                aria-invalid={Boolean(galat[i.nama])}
                aria-describedby={`${id}-${i.nama}-pesan`}
                onChange={(e) => {
                  const v = e.target.value;
                  simpan.reset();
                  setNilai((n) => ({ ...n, [i.nama]: v }));
                  // Pesan salah diperbarui sambil mengetik, tetapi tidak muncul sebelum isian selesai.
                  setGalat((g) => ({ ...g, [i.nama]: g[i.nama] ? periksa(i.nama, v) : "" }));
                }}
                onBlur={(e) => {
                  const v = e.target.value;
                  if (v) setGalat((g) => ({ ...g, [i.nama]: periksa(i.nama, v) }));
                }}
              />
              <p id={`${id}-${i.nama}-pesan`} role="status" className="min-h-5 text-sm leading-5 text-destructive">
                {galat[i.nama]}
              </p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={simpan.isPending}>Simpan profil</Button>
          {adaClerk && (
            <SignOutButton redirectUrl="/">
              <Button type="button" variant="outline">
                <LogOut aria-hidden="true" />
                Keluar
              </Button>
            </SignOutButton>
          )}
        </div>
        {simpan.isSuccess && <p role="status" className="rounded-lg bg-accent p-2.5 text-primary">Profil tersimpan.</p>}
        {simpan.error && <p role="alert" className="rounded-lg bg-rugi-lembut p-2.5 text-destructive">{simpan.error.message}</p>}
      </form>
    </Kartu>
  );
}

export function HalamanProfil() {
  const kueri = useProfil();
  return (
    <Halaman judul="Profil" keterangan="Atur data akun, toko, dan sumber laporan.">
      <Isi kueri={kueri} kartu={2}>
        {(data) => (
          <>
            <Berdampingan className="lebar:items-start">
              <FormProfil awal={data.profil} />
              <Kartu className="lebar:flex-380">
                <JudulKartu judul="Izin Agen Cuapi" keterangan="Anggaran hanya berubah setelah Anda setuju." />
                <ul>
                  {IZIN.map((izin) => (
                    <li key={izin.nama} className="flex items-center justify-between gap-2 border-b py-3 last:border-b-0">
                      <span>{izin.nama}</span>
                      {izin.perluSetuju ? <Badge variant="awas">Perlu persetujuan</Badge> : <Badge variant="untung">Aktif</Badge>}
                    </li>
                  ))}
                </ul>
              </Kartu>
            </Berdampingan>
            <Kartu>
              <JudulKartu judul="Marketplace toko" keterangan="Sumber data tiap marketplace" />
              <Tabel
                label="Marketplace toko"
                baris={data.marketplace}
                kunci={(m) => m.nama}
                kolom={[
                  { judul: "Marketplace", isi: (m) => m.nama },
                  { judul: "Sumber data", isi: (m) => m.sumber },
                  { judul: "Terakhir masuk", isi: (m) => m.terakhir ?? "Belum ada" },
                  {
                    judul: "Status",
                    isi: (m) => (m.terhubung ? <Badge variant="untung">Terhubung</Badge> : <Badge variant="awas">Belum terhubung</Badge>),
                  },
                ]}
              />
              <div>
                <Button asChild variant="outline">
                  <Link href="/dashboard/integrasi">Kelola integrasi</Link>
                </Button>
              </div>
            </Kartu>
          </>
        )}
      </Isi>
    </Halaman>
  );
}
