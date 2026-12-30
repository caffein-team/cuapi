"use client";

import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Kartu, JudulKartu } from "./kartu";

/** Kartu yang tampil saat peran pengguna tidak memiliki izin untuk membuka halaman. */
export function TanpaIzin({ izin, judul = "Anda tidak memiliki akses ke halaman ini" }: { izin: string; judul?: string }) {
  const { user } = useAuth();
  return (
    <Kartu role="alert" className="items-start gap-3">
      <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-full bg-awas text-awas-teks">
        <LockKeyhole className="size-5" />
      </span>
      <JudulKartu
        judul={judul}
        keterangan={`Peran Anda (${user?.roleName ?? "Tanpa peran"}) tidak memiliki izin "${izin}". Hubungi admin perusahaan untuk meminta akses.`}
      />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href="/dashboard">Kembali ke Ringkasan</Link>
        </Button>
      </div>
    </Kartu>
  );
}
