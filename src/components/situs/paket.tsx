import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DaftarCentang } from "./potongan";

export type HargaToko = { harga: string; per: string; keterangan: string };

const GRATIS = ["1 marketplace", "Sampai 10 produk", "Laba per produk dan simulasi harga", "20 pertanyaan ke Agen Cuapi per bulan"];
const TOKO = [
  "3 marketplace: Shopee, Tokopedia, TikTok Shop",
  "Sampai 500 produk",
  "Performa iklan per marketplace",
  "300 pertanyaan ke Agen Cuapi per bulan",
  "Usulan anggaran dan catatan persetujuan",
  "Pasang iklan ke Google, Meta, dan TikTok Ads",
];

function Paket({ nama, untuk, harga, per, keterangan, isi, utama }: HargaToko & { nama: string; untuk: string; isi: string[]; utama?: boolean }) {
  const redup = utama ? "text-band-redup" : "text-muted-foreground";
  return (
    <section
      aria-label={`Paket ${nama}`}
      className={cn("flex min-w-0 flex-col gap-[22px] rounded-[10px] border p-6 web:p-8", utama ? "border-band bg-band text-band-foreground [--ring:#ffffff]" : "bg-card")}
    >
      <div className="flex flex-col gap-1">
        <h3 className="text-[22px] leading-[30px] font-semibold">{nama}</h3>
        <p className={redup}>{untuk}</p>
      </div>
      <div>
        <p className="text-[40px] leading-12 font-bold tracking-[-0.02em]">
          {harga}
          <span className={cn("text-base font-medium tracking-normal", redup)}> {per}</span>
        </p>
        <p className={cn("min-h-6", redup)}>{keterangan}</p>
      </div>
      <DaftarCentang isi={isi} className={utama ? "text-[#6fdcb0]" : undefined} />
      <Button asChild size="lg" variant={utama ? "default" : "outline"} className={cn("mt-auto", utama && "border-white bg-white text-[#0b3b2e] hover:bg-white/90")}>
        <Link href="/dashboard">Coba paket {nama}</Link>
      </Button>
    </section>
  );
}

export function DuaPaket({ toko }: { toko: HargaToko }) {
  return (
    <div className="grid gap-5 web:grid-cols-2">
      <Paket nama="Gratis" untuk="Untuk mulai mengecek satu toko." harga="Rp0" per="/ bulan" keterangan="Tanpa batas waktu." isi={GRATIS} />
      <Paket nama="Toko" untuk="Untuk toko yang jualan dan beriklan di beberapa tempat." {...toko} isi={TOKO} utama />
    </div>
  );
}

export function CatatanHarga() {
  return (
    <p className="max-w-[640px] text-sm leading-[21px] text-muted-foreground">
      Harga rencana, bisa berubah sebelum rilis. Pembayaran belum dibuka, jadi semua fitur bisa dicoba dulu dengan data contoh.
    </p>
  );
}
