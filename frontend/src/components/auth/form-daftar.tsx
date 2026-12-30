"use client";

import { ArrowRight, Building2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/klien";
import { BingkaiAuth, KotakGalat, Pemisah } from "./bingkai-auth";
import { InputSandi } from "./input-sandi";
import { MasukGoogle } from "./masuk-google";

export function FormDaftar() {
  const router = useRouter();
  const cari = useSearchParams();
  const [nama, setNama] = useState("");
  const [perusahaan, setPerusahaan] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  const paket = cari.get("paket");
  const siklus = cari.get("siklus");
  const nextPaket = paket === "professional" || paket === "enterprise" ? `/dashboard/langganan/paket?paket=${paket}&siklus=${siklus === "tahunan" ? "tahunan" : "bulanan"}` : null;

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    setGalat(null);
    if (!nama.trim()) return setGalat("Nama lengkap wajib diisi.");
    if (!perusahaan.trim()) return setGalat("Nama perusahaan wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setGalat("Format email tidak valid.");
    if (sandi.length < 8) return setGalat("Kata sandi minimal 8 karakter.");

    setMengirim(true);
    try {
      const res = await api.auth.register({
        name: nama.trim(),
        companyName: perusahaan.trim(),
        email: email.trim(),
        password: sandi,
      });
      toast.success(res.requiresVerification ? "Kode verifikasi telah dibuat." : res.message, {
        description: res.devCode ? "Mode pengembangan: kode OTP ditampilkan di halaman verifikasi." : undefined,
      });
      const q = new URLSearchParams({ email: res.email });
      if (res.devCode) q.set("kode", res.devCode);
      if (nextPaket) q.set("next", nextPaket);
      router.push(`/verifikasi?${q.toString()}`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Pendaftaran gagal.");
    } finally {
      setMengirim(false);
    }
  };

  return (
    <BingkaiAuth
      judul="Buat akun Cuapi"
      keterangan="Daftarkan perusahaan Anda, verifikasi email, lalu hubungkan akun iklan pertama."
      catatan={
        <>
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-semibold text-primary underline underline-offset-2 hover:text-foreground">
            Masuk di sini
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <MasukGoogle
          teks="Daftar dengan Google"
          onSukses={(data) => {
            router.replace(nextPaket ?? "/dashboard");
            void data;
          }}
        />
        <Pemisah teks="atau daftar dengan email" />

        <form onSubmit={kirim} className="flex flex-col gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="daftar-nama">Nama lengkap</Label>
              <Input
                id="daftar-nama"
                autoComplete="name"
                placeholder="Nama Anda"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="daftar-perusahaan">Nama perusahaan</Label>
              <div className="relative">
                <Building2 aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="daftar-perusahaan"
                  autoComplete="organization"
                  placeholder="PT atau studio Anda"
                  value={perusahaan}
                  onChange={(e) => setPerusahaan(e.target.value)}
                  maxLength={120}
                  className="pl-9"
                  required
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="daftar-email">Email kerja</Label>
            <Input
              id="daftar-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="nama@perusahaan.co.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="daftar-sandi">Kata sandi</Label>
            <InputSandi
              id="daftar-sandi"
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              minLength={8}
              maxLength={100}
              required
            />
            <p className="text-[13px] leading-5 text-muted-foreground">Gunakan minimal 8 karakter. Anda akan menjadi admin perusahaan.</p>
          </div>
          {galat && <KotakGalat pesan={galat} />}
          <Button type="submit" size="lg" disabled={mengirim} className="w-full">
            {mengirim ? "Membuat akun…" : "Daftar & kirim kode OTP"}
            {!mengirim && <ArrowRight aria-hidden="true" />}
          </Button>
          <p className="flex items-start gap-2 text-[13px] leading-5 text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            Data perusahaan Anda terpisah dari perusahaan lain. Paket gratis tidak memerlukan kartu kredit.
          </p>
        </form>
      </div>
    </BingkaiAuth>
  );
}
