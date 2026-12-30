"use client";

import { ArrowRight, KeyRound, MailCheck, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { BingkaiAuth, KotakGalat } from "./bingkai-auth";
import { tujuanSetelahMasuk } from "./form-masuk";

const hanyaAngka = (teks: string) => teks.replace(/\D/g, "").slice(0, 6);

export function FormVerifikasi() {
  const router = useRouter();
  const cari = useSearchParams();
  const { masuk } = useAuth();
  const [email, setEmail] = useState(() => cari.get("email") ?? "");
  const [kode, setKode] = useState(() => hanyaAngka(cari.get("kode") ?? ""));
  const [devCode, setDevCode] = useState<string | null>(() => cari.get("kode"));
  const [info, setInfo] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [mengirimUlang, setMengirimUlang] = useState(false);
  const [hitung, setHitung] = useState(0);

  const next = cari.get("next");

  useEffect(() => {
    if (hitung <= 0) return;
    const t = window.setInterval(() => setHitung((n) => (n <= 1 ? 0 : n - 1)), 1000);
    return () => window.clearInterval(t);
  }, [hitung]);

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    setGalat(null);
    const emailBersih = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih)) return setGalat("Masukkan email yang valid.");
    if (kode.length !== 6) return setGalat("Kode OTP harus 6 digit angka.");
    setMengirim(true);
    try {
      const data = await api.auth.verifyOtp({ email: emailBersih, code: kode });
      masuk(data);
      toast.success("Email terverifikasi!", { description: `Selamat datang di Cuapi, ${data.user.name.split(" ")[0]}.` });
      router.replace(tujuanSetelahMasuk(next));
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Verifikasi gagal.");
    } finally {
      setMengirim(false);
    }
  };

  const kirimUlang = async () => {
    setGalat(null);
    setInfo(null);
    const emailBersih = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih)) return setGalat("Masukkan email yang valid terlebih dahulu.");
    setMengirimUlang(true);
    try {
      const res = await api.auth.resendOtp({ email: emailBersih });
      setInfo(res.message);
      if (res.devCode) {
        setDevCode(res.devCode);
        toast.info("Kode OTP baru dibuat (mode pengembangan).", { description: `Kode: ${res.devCode}` });
      } else {
        toast.success(res.message);
      }
      setHitung(60);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengirim ulang kode.");
    } finally {
      setMengirimUlang(false);
    }
  };

  return (
    <BingkaiAuth
      judul="Verifikasi email Anda"
      keterangan="Masukkan 6 digit kode OTP yang kami kirim ke email Anda. Kode berlaku 10 menit."
      catatan={
        <>
          Salah email?{" "}
          <Link href="/daftar" className="font-semibold text-primary underline underline-offset-2 hover:text-foreground">
            Daftar ulang
          </Link>{" "}
          atau{" "}
          <Link href="/masuk" className="font-semibold text-primary underline underline-offset-2 hover:text-foreground">
            masuk
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {devCode && (
          <section aria-label="Kode OTP mode pengembangan" className="flex flex-col gap-2.5 rounded-xl border border-awas-garis bg-awas px-4 py-3.5 text-awas-teks">
            <div className="flex items-start gap-2.5">
              <KeyRound aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5">
                <p className="font-semibold">Mode pengembangan — SMTP belum dikonfigurasi</p>
                <p>Kode OTP Anda ditampilkan di sini sebagai pengganti email:</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <code className="rounded-lg border border-awas-garis bg-card px-3 py-1.5 font-mono text-xl font-bold tracking-[0.3em] text-foreground">
                {devCode}
              </code>
              <Button type="button" variant="outline" size="sm" className="min-h-9" onClick={() => setKode(devCode)}>
                Isi kode otomatis
              </Button>
            </div>
          </section>
        )}

        <form onSubmit={kirim} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="verifikasi-email">Email</Label>
            <Input
              id="verifikasi-email"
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
            <Label htmlFor="verifikasi-kode">Kode OTP (6 digit)</Label>
            <Input
              id="verifikasi-kode"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              placeholder="••••••"
              value={kode}
              onChange={(e) => setKode(hanyaAngka(e.target.value))}
              className="h-13 text-center font-mono text-2xl font-semibold tracking-[0.45em]"
              maxLength={6}
              required
              autoFocus={!kode}
            />
            <p className="text-[13px] leading-5 text-muted-foreground">Periksa kotak masuk atau folder spam. Kode hanya dapat dipakai sekali.</p>
          </div>
          {info && (
            <p className="flex items-start gap-2 rounded-lg border bg-card px-3 py-2.5 text-sm leading-5 text-muted-foreground">
              <MailCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              {info}
            </p>
          )}
          {galat && <KotakGalat pesan={galat} />}
          <Button type="submit" size="lg" disabled={mengirim} className="w-full">
            {mengirim ? "Memverifikasi…" : "Verifikasi & buka dashboard"}
            {!mengirim && <ArrowRight aria-hidden="true" />}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={kirimUlang}
            disabled={mengirimUlang || hitung > 0}
          >
            <RefreshCw aria-hidden="true" className={mengirimUlang ? "animate-spin" : undefined} />
            {mengirimUlang ? "Mengirim ulang…" : hitung > 0 ? `Kirim ulang kode dalam ${hitung} dtk` : "Kirim ulang kode OTP"}
          </Button>
        </form>
      </div>
    </BingkaiAuth>
  );
}
