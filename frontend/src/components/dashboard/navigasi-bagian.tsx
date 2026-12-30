"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { OPSI_PERIODE } from "@/lib/periode";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

export const bagian = {
  analisis: [
    ["/dashboard", "Performa"],
    ["/dashboard/riwayat", "Riwayat"],
    ["/dashboard/temuan", "Temuan"],
    ["/dashboard/teratas", "Kampanye teratas"],
  ],
  akun: [
    ["/dashboard/akun", "Akun iklan"],
    ["/dashboard/akun/sinkronisasi", "Riwayat sinkronisasi"],
  ],
  tim: [
    ["/dashboard/tim", "Anggota"],
    ["/dashboard/tim/undangan", "Undangan"],
    ["/dashboard/tim/peran", "Peran & izin"],
  ],
  crm: [
    ["/dashboard/crm", "Prospek"],
    ["/dashboard/crm/tindak-lanjut", "Tindak lanjut"],
    ["/dashboard/crm/hasil", "Hasil per kampanye"],
  ],
  langganan: [
    ["/dashboard/langganan", "Langganan saya"],
    ["/dashboard/langganan/paket", "Pilih paket"],
    ["/dashboard/langganan/tagihan", "Tagihan"],
  ],
  profil: [
    ["/dashboard/profil", "Profil"],
    ["/dashboard/profil/keamanan", "Keamanan"],
    ["/dashboard/profil/agen", "Agen AI"],
    ["/dashboard/profil/akses", "Hak akses"],
    ["/dashboard/profil/perusahaan", "Perusahaan"],
  ],
} as const;

export function NavigasiBagian({
  grup,
  kampanye = false,
  detail,
}: {
  grup: keyof typeof bagian;
  kampanye?: boolean;
  detail?: number;
}) {
  const jalur = usePathname();
  const { boleh } = useAuth();
  const cari = useSearchParams();
  const params = new URLSearchParams();
  if (grup === "analisis") {
    for (const nama of ["periode", "platform", "kampanye"]) {
      const nilai = cari.get(nama);
      if (nilai) params.set(nama, nilai);
    }
  }
  return (
    <nav aria-label="Bagian halaman" className="flex flex-wrap gap-x-4 border-b text-sm font-medium">
      {bagian[grup].map(([path, label]) => {
        if (path === "/dashboard/crm/hasil" && !boleh("campaigns:view")) return null;
        if ((kampanye || detail) && path === "/dashboard/teratas") return null;
        const href = detail ? path.replace("/dashboard", `/dashboard/kampanye/${detail}`) : path;
        const aktif = jalur === href;
        return (
          <Link
            key={href}
            href={params.size ? `${href}?${params}` : href}
            aria-current={aktif ? "page" : undefined}
            className={cn(
              "border-b-2 py-2",
              aktif ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function usePeriodeAnalisis() {
  const cari = useSearchParams();
  return OPSI_PERIODE.find((o) => o.nilai === cari.get("periode"))?.nilai ?? "30";
}

export function ubahFilter(nilai: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [nama, isi] of Object.entries(nilai)) {
    if (isi === null) url.searchParams.delete(nama);
    else url.searchParams.set(nama, isi);
  }
  window.history.replaceState(null, "", url);
}
