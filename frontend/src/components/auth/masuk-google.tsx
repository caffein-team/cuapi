"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import type { AuthResponse } from "@/lib/tipe";
import { KotakGalat } from "./bingkai-auth";
import { TombolGoogle } from "./tombol-google";

/**
 * Tombol Google + dialog onboarding perusahaan.
 * Pengguna Google baru diarahkan membuat workspace dulu sebelum masuk ke dashboard.
 */
export function MasukGoogle({ onSukses, teks }: { onSukses: (data: AuthResponse) => void; teks?: string }) {
  const { masuk } = useAuth();
  const [kredensial, setKredensial] = useState<string | null>(null);
  const [perusahaan, setPerusahaan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState(false);

  const kirim = async (credential: string, companyName: string | undefined, diDialog: boolean) => {
    setMemproses(true);
    setGalat(null);
    try {
      const data = await api.auth.google({ credential, companyName });
      setKredensial(null);
      masuk(data);
      toast.success(`Selamat datang, ${data.user.name.split(" ")[0]}!`);
      onSukses(data);
    } catch (err) {
      if (err instanceof ApiError && err.code === "GOOGLE_ONBOARDING_REQUIRED") {
        setKredensial(credential);
        return;
      }
      const pesan = err instanceof Error ? err.message : "Gagal masuk dengan Google.";
      if (diDialog) setGalat(pesan);
      else toast.error(pesan);
    } finally {
      setMemproses(false);
    }
  };

  const kirimPerusahaan = (e: FormEvent) => {
    e.preventDefault();
    if (!kredensial) return;
    if (!perusahaan.trim()) {
      setGalat("Nama perusahaan wajib diisi.");
      return;
    }
    void kirim(kredensial, perusahaan.trim(), true);
  };

  return (
    <>
      <TombolGoogle
        teks={teks}
        onCredential={(credential) => {
          setPerusahaan("");
          setGalat(null);
          void kirim(credential, undefined, false);
        }}
        onGagal={(pesan) => toast.error(pesan)}
      />

      <Dialog
        open={Boolean(kredensial)}
        onOpenChange={(buka) => {
          if (!buka && !memproses) {
            setKredensial(null);
            setGalat(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat workspace perusahaan</DialogTitle>
            <DialogDescription>
              Akun Google Anda belum terhubung ke perusahaan mana pun. Masukkan nama perusahaan untuk membuat workspace baru. Anda akan menjadi
              admin perusahaannya.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimPerusahaan} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="google-perusahaan">Nama perusahaan</Label>
              <Input
                id="google-perusahaan"
                value={perusahaan}
                onChange={(e) => setPerusahaan(e.target.value)}
                placeholder="Contoh: Nusantara Creative"
                maxLength={120}
                required
                autoFocus
              />
            </div>
            {galat && <KotakGalat pesan={galat} />}
            <DialogFooter className="-mx-6 -mb-6 mt-1">
              <Button type="button" variant="outline" onClick={() => setKredensial(null)} disabled={memproses}>
                Batal
              </Button>
              <Button type="submit" disabled={memproses}>
                {memproses ? "Membuat workspace…" : "Buat & masuk"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
