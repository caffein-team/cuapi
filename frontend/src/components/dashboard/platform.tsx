import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { persenPerubahan } from "@/lib/format";
import type { Platform } from "@/lib/tipe";
import { cn } from "@/lib/utils";

export const PLATFORM_META: Record<Platform, { nama: string; pendek: string; titik: string; latar: string; teks: string }> = {
  meta: { nama: "Meta Ads", pendek: "Meta", titik: "bg-blue-500", latar: "bg-blue-500/12", teks: "text-blue-700 dark:text-blue-300" },
  google: { nama: "Google Ads", pendek: "Google", titik: "bg-emerald-500", latar: "bg-emerald-500/12", teks: "text-emerald-700 dark:text-emerald-300" },
  tiktok: { nama: "TikTok Ads", pendek: "TikTok", titik: "bg-slate-500", latar: "bg-slate-500/12", teks: "text-slate-700 dark:text-slate-200" },
};

export function PlatformBadge({ platform, className }: { platform: Platform | string; className?: string }) {
  const m = PLATFORM_META[platform as Platform];
  if (!m) return <Badge variant="netral">{platform}</Badge>;
  return (
    <span
      className={cn(
        "inline-flex min-h-6 w-fit shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        m.latar,
        m.teks,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", m.titik)} />
      {m.nama}
    </span>
  );
}

export function BadgeStatusKampanye({ status }: { status: string }) {
  if (status === "ACTIVE") return <Badge variant="untung">Aktif</Badge>;
  if (status === "PAUSED") return <Badge variant="awas">Dijeda</Badge>;
  if (status === "ENDED") return <Badge variant="netral">Berakhir</Badge>;
  return <Badge variant="netral">{status}</Badge>;
}

export function BadgeStatusUsulan({ status }: { status: string }) {
  if (status === "pending") return <Badge variant="awas">Menunggu</Badge>;
  if (status === "approved") return <Badge variant="untung">Disetujui</Badge>;
  if (status === "rejected") return <Badge variant="netral">Ditolak</Badge>;
  if (status === "failed") return <Badge variant="rugi">Gagal</Badge>;
  return <Badge variant="netral">{status}</Badge>;
}

export function BadgeStatusInvoice({ status }: { status: string }) {
  if (status === "paid") return <Badge variant="untung">Lunas</Badge>;
  if (status === "pending") return <Badge variant="awas">Menunggu</Badge>;
  if (status === "expired") return <Badge variant="netral">Kedaluwarsa</Badge>;
  if (status === "failed") return <Badge variant="rugi">Gagal</Badge>;
  return <Badge variant="netral">{status}</Badge>;
}

export function BadgeStatusAnggota({ status }: { status: string }) {
  if (status === "active") return <Badge variant="untung">Aktif</Badge>;
  if (status === "pending") return <Badge variant="awas">Menunggu verifikasi</Badge>;
  if (status === "suspended") return <Badge variant="rugi">Ditangguhkan</Badge>;
  return <Badge variant="netral">{status}</Badge>;
}

export function TingkatKeyakinan({ severity }: { severity: string }) {
  if (severity === "tinggi") return <Badge variant="rugi">Prioritas tinggi</Badge>;
  if (severity === "sedang") return <Badge variant="awas">Perlu perhatian</Badge>;
  return <Badge variant="untung">Peluang</Badge>;
}

/** Selisih persentase dibanding periode sebelumnya. `arah` menentukan warna: naik bagus, naik buruk, atau netral. */
export function Delta({
  nilai,
  arah = "netral",
  className,
  labelPembanding,
}: {
  nilai: number | null | undefined;
  arah?: "baik" | "buruk" | "netral";
  className?: string;
  labelPembanding?: string;
}) {
  if (nilai === null || nilai === undefined) {
    return <span className={cn("text-[13px] text-muted-foreground", className)}>Tanpa pembanding</span>;
  }
  const naik = nilai > 0;
  const turun = nilai < 0;
  const Ikon = naik ? ArrowUpRight : turun ? ArrowDownRight : Minus;
  const menguntungkan = arah === "netral" ? null : arah === "baik" ? naik : turun;
  const warna =
    nilai === 0 || menguntungkan === null
      ? "text-muted-foreground"
      : menguntungkan
        ? "text-primary"
        : "text-destructive";
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1 text-[13px]", className)}>
      <span className={cn("inline-flex items-center gap-0.5 font-semibold", warna)}>
        <Ikon aria-hidden="true" className="size-3.5" />
        {persenPerubahan(nilai)}
      </span>
      {labelPembanding && <span className="text-muted-foreground">{labelPembanding}</span>}
    </span>
  );
}

export function Metrik({ label, nilai, className }: { label: string; nilai: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)}>
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-base leading-6 font-semibold break-words">{nilai}</dd>
    </div>
  );
}
