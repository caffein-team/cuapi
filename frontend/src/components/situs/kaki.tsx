import Link from "next/link";
import { cn } from "@/lib/utils";
import { WADAH } from "./potongan";

const TAUTAN = [
  ["/", "Beranda"],
  ["/dashboard", "Dashboard contoh"],
  ["/harga", "Harga"],
  ["/dashboard/agen", "Tanya Agen"],
  ["/tentang", "Tentang"],
  ["/dashboard/integrasi", "Integrasi"],
];

export function KakiSitus() {
  return (
    <footer className="bg-band text-[15px] leading-[23px] text-band-foreground [--ring:#ffffff]">
      <div className={cn(WADAH, "flex flex-col gap-8 pt-12 pb-8")}>
        <div className="flex flex-col justify-between gap-6 web:flex-row web:gap-12">
          <div className="flex max-w-[460px] flex-col gap-3">
            <p className="text-2xl leading-8 font-bold">Cuapi</p>
            <p className="text-band-redup">
              Hitung laba bersih toko dari Shopee, Tokopedia, dan TikTok Shop, lalu tinjau usulan iklannya sebelum diterapkan.
            </p>
          </div>
          <nav aria-label="Tautan kaki" className="grid grid-cols-[repeat(2,max-content)] gap-x-14">
            {TAUTAN.map(([tujuan, nama]) => (
              <Link key={tujuan} href={tujuan} className="inline-flex min-h-11 items-center rounded hover:underline">
                {nama}
              </Link>
            ))}
          </nav>
        </div>
        <p className="border-t border-white/22 pt-5 text-[13px] leading-5 text-band-redup">
          Prototipe hackathon 2026. Semua angka memakai data contoh. Shopee, Tokopedia, dan TikTok Shop adalah merek milik pemiliknya
          masing-masing, dan Cuapi tidak berafiliasi dengan mereka.
        </p>
      </div>
    </footer>
  );
}
