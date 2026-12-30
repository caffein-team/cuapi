"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { waktu } from "@/lib/format";
import { BingkaiAuth, KotakGalat } from "./bingkai-auth";
import { InputSandi } from "./input-sandi";

function ikutiTautan(ubah: () => void) {
  window.addEventListener("hashchange", ubah);
  return () => window.removeEventListener("hashchange", ubah);
}

export function FormUndangan() {
  const token = useSyncExternalStore(ikutiTautan, () => window.location.hash.slice(1), () => "");
  return <Konfirmasi key={token} token={token} />;
}

function Konfirmasi({ token }: { token: string }) {
  const { masuk, user, siap } = useAuth();
  const router = useRouter();
  const { data, error } = useQuery({
    queryKey: ["cek-undangan", token],
    enabled: !!token,
    queryFn: () => api.undangan.cek(token),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const terima = useMutation({
    mutationFn: api.undangan.terima,
    onSuccess: (hasil) => {
      masuk(hasil);
      const izin = hasil.user.permissions;
      router.replace(
        izin.includes("dashboard:view") ? "/dashboard" : izin.includes("crm:view") ? "/dashboard/crm" : "/dashboard/profil",
      );
    },
  });
  return (
    <BingkaiAuth
      judul={data ? `Gabung dengan ${data.company}` : "Undangan tim"}
      keterangan={
        data ? `Peran: ${data.roleName} · Berlaku hingga ${waktu(data.expiresAt)}` : "Verifikasi undangan perusahaan Anda."
      }
    >
      {!token ? <KotakGalat pesan="Tautan tidak lengkap. Buka kembali tautan dari email undangan." /> : error ? (
        <KotakGalat pesan={error.message} />
      ) : !data || !siap ? (
        <p>Memeriksa undangan…</p>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            terima.mutate({ name: String(form.get("name")).trim(), password: String(form.get("password")), token });
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="email">Email undangan</Label>
            <Input id="email" readOnly value={data.email} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="name">Nama lengkap</Label>
            <Input id="name" name="name" required maxLength={100} autoComplete="name" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="password">Buat kata sandi</Label>
            <InputSandi
              id="password"
              name="password"
              required
              minLength={8}
              maxLength={100}
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
            />
          </div>
          {user && (
            <p className="text-xs text-muted-foreground">
              Jika Anda bergabung, sesi {user.email} di browser ini akan diganti dengan akun baru.
            </p>
          )}
          {terima.error && <KotakGalat pesan={terima.error.message} />}
          <Button disabled={terima.isPending}>{terima.isPending ? "Bergabung…" : "Terima undangan"}</Button>
        </form>
      )}
    </BingkaiAuth>
  );
}
