"use client";

import { ArrowRight, Info, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import type { AuthResponse } from "@/lib/tipe";
import { BingkaiAuth, KotakGalat, Pemisah } from "./bingkai-auth";
import { InputSandi } from "./input-sandi";
import { MasukGoogle } from "./masuk-google";

const DEMO = { email: "admin@cuapi.id", password: "DemoCuapi2026!" };

export function tujuanSetelahMasuk(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/dashboard";
}

export function FormMasuk() {
  const router = useRouter();
  const cari = useSearchParams();
  const { masuk } = useAuth();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const sesiBerakhir = cari.get("sesi") === "berakhir";

  const lanjut = (data: AuthResponse) => {
    masuk(data);
    const tujuan = tujuanSetelahMasuk(cari.get("next"));
    const izin = data.user.permissions;
    router.replace(tujuan === "/dashboard" && !izin.includes("dashboard:view")
      ? izin.includes("crm:view") ? "/dashboard/crm" : "/dashboard/profil"
      : tujuan);
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    setGalat(null);
    if (!email.trim() || !sandi) {
      setGalat("Email dan kata sandi wajib diisi.");
      return;
    }
    setMengirim(true);
    try {
      const data = await api.auth.login({ email: email.trim(), password: sandi });
      toast.success(`Selamat datang kembali, ${data.user.name.split(" ")[0]}!`);
      lanjut(data);
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        toast.info("Email belum diverifikasi", { description: "Kami arahkan ke halaman verifikasi OTP." });
        router.push(`/verifikasi?email=${encodeURIComponent(email.trim())}`);
        return;
      }
      setGalat(err instanceof Error ? err.message : "Gagal masuk.");
    } finally {
      setMengirim(false);
    }
  };

  return (
    <BingkaiAuth
      judul="Masuk ke Cuapi"
      keterangan="Kelola metrik iklan, usulan agen AI, dan tim Anda dari satu tempat."
      catatan={
        <>
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-semibold text-primary underline underline-offset-2 hover:text-foreground">
            Daftar gratis
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {sesiBerakhir && (
          <p className="flex items-start gap-2 rounded-lg border bg-card px-3 py-2.5 text-sm leading-5 text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            Sesi Anda berakhir atau tidak valid. Silakan masuk kembali.
          </p>
        )}

        <MasukGoogle onSukses={lanjut} />
        <Pemisah />

        <form onSubmit={kirim} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="masuk-email">Email</Label>
            <Input
              id="masuk-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="nama@perusahaan.co.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(galat) || undefined}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="masuk-sandi">Kata sandi</Label>
            <InputSandi
              id="masuk-sandi"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              required
            />
          </div>
          {galat && <KotakGalat pesan={galat} />}
          <Button type="submit" size="lg" disabled={mengirim} className="w-full">
            {mengirim ? "Memeriksa…" : "Masuk"}
            {!mengirim && <ArrowRight aria-hidden="true" />}
          </Button>
        </form>

        <section aria-label="Akun demo" className="flex flex-col gap-2.5 rounded-xl border border-dashed bg-card p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5">
              <p className="font-semibold">Coba dengan akun demo</p>
              <p className="text-muted-foreground">
                Admin perusahaan: <code className="font-mono text-[13px] text-foreground">admin@cuapi.id</code> ·{" "}
                <code className="font-mono text-[13px] text-foreground">DemoCuapi2026!</code>
              </p>
              <p className="text-muted-foreground">
                Staf: <code className="font-mono text-[13px] text-foreground">staff@cuapi.id</code> atau{" "}
                <code className="font-mono text-[13px] text-foreground">analis@cuapi.id</code>
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-9 w-fit"
            onClick={() => {
              setEmail(DEMO.email);
              setSandi(DEMO.password);
              setGalat(null);
            }}
          >
            Isi otomatis
          </Button>
        </section>
      </div>
    </BingkaiAuth>
  );
}
