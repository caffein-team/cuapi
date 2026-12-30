import { Check, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { angka, rupiah } from "@/lib/format";
import { tautanDaftarPaket } from "@/lib/paket";
import type { BillingCycle, Paket } from "@/lib/tipe";
import { cn } from "@/lib/utils";

function keteranganHarga(p: Paket, siklus: BillingCycle): { per: string; catatan: string } {
  if (p.priceMonthly === 0) {
    return { per: "per bulan", catatan: "Gratis selamanya. Tanpa kartu kredit." };
  }
  if (siklus === "yearly") {
    return {
      per: "per tahun",
      catatan: `Setara ${rupiah(Math.round(p.priceYearly / 12))} per bulan, ditagih setahun sekali.`,
    };
  }
  return {
    per: "per bulan",
    catatan: `Atau ${rupiah(p.priceYearly)} per tahun — hemat 2 bulan.`,
  };
}

/** Tiga kartu paket (Gratis, Profesional, Enterprise) dengan tautan pendaftaran. */
export function TigaPaket({ paket, siklus }: { paket: Paket[]; siklus: BillingCycle }) {
  return (
    <div className="grid items-stretch gap-5 web:grid-cols-3">
      {paket.map((p) => {
        const utama = Boolean(p.popular);
        const harga = siklus === "yearly" ? p.priceYearly : p.priceMonthly;
        const { per, catatan } = keteranganHarga(p, siklus);
        const redup = utama ? "text-band-redup" : "text-muted-foreground";
        return (
          <section
            key={p.id}
            aria-label={`Paket ${p.name}`}
            className={cn(
              "flex min-w-0 flex-col gap-5 rounded-[14px] border p-6 web:p-7",
              utama ? "border-band bg-band text-band-foreground [--ring:#ffffff] web:-my-2 web:py-9" : "bg-card",
            )}
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[22px] leading-[30px] font-semibold">{p.name}</h3>
                {utama && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[12px] leading-4 font-semibold text-white">
                    <Sparkles aria-hidden="true" className="size-3.5" />
                    Paling populer
                  </span>
                )}
              </div>
              <p className={cn("min-h-12 text-[15px] leading-[23px]", redup)}>{p.tagline}</p>
            </div>

            <div>
              <p className="text-[38px] leading-[46px] font-bold tracking-[-0.02em] whitespace-nowrap">{rupiah(harga)}</p>
              <p className={cn("text-sm leading-[21px] font-medium", redup)}>{per}</p>
              <p className={cn("mt-1 min-h-6 text-sm leading-[21px]", redup)}>{catatan}</p>
            </div>

            <p className={cn("rounded-lg px-3 py-2.5 text-sm leading-5", utama ? "bg-white/10" : "bg-muted")}>
              Hingga <strong className="font-semibold">{p.limits.accounts} akun iklan</strong>,{" "}
              <strong className="font-semibold">{p.limits.staff} anggota tim</strong>, dan{" "}
              <strong className="font-semibold">{angka(p.limits.aiMessages)} pesan agen AI</strong> per bulan.
            </p>

            <ul className="flex flex-col gap-2.5">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[15px] leading-[23px]">
                  <Check aria-hidden="true" className={cn("mt-[3px] size-[18px] shrink-0", utama ? "text-[#6fdcb0]" : "text-primary")} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-2">
              <Button
                asChild
                size="lg"
                variant={utama ? "default" : "outline"}
                className={cn("w-full", utama && "border-white bg-white text-[#0b3b2e] hover:bg-white/90")}
              >
                <Link href={tautanDaftarPaket(p.id, siklus)}>{p.id === "free" ? "Mulai gratis" : `Pilih ${p.name}`}</Link>
              </Button>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function CatatanHarga() {
  return (
    <p className="max-w-[660px] text-sm leading-[21px] text-muted-foreground">
      Harga dalam Rupiah. Pembayaran tahunan setara harga 10 bulan. Tagihan dibuat lewat Xendit dan paket aktif otomatis setelah pembayaran
      terkonfirmasi.
    </p>
  );
}
