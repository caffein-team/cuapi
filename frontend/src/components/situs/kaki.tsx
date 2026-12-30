import Link from "next/link";
import { WADAH } from "./potongan";

const TAUTAN: [string, string][] = [
  ["/", "Beranda"],
  ["/harga", "Harga"],
  ["/tentang", "Tentang"],
  ["/masuk", "Masuk"],
  ["/daftar", "Daftar gratis"],
];

export function KakiSitus() {
  return (
    <footer className="bg-band text-[15px] leading-[23px] text-band-foreground [--ring:#ffffff]">
      <div className={WADAH + " flex flex-col gap-8 pt-12 pb-8"}>
        <div className="flex flex-col justify-between gap-6 web:flex-row web:gap-12">
          <div className="flex max-w-[520px] flex-col gap-3">
            <p className="text-2xl leading-8 font-bold">Cuapi</p>
            <p className="text-band-redup">
              Satu dashboard untuk metrik Meta Ads, Google Ads, dan TikTok Ads. Agen AI menganalisis performa dan mengusulkan tindakan —
              Anda yang memutuskan.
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
          Cuapi adalah proyek kompetisi pengembangan perangkat lunak. Meta Ads, Google Ads, dan TikTok Ads adalah merek milik pemiliknya
          masing-masing; Cuapi tidak berafiliasi dengan mereka. Saat mode demo aktif, angka dashboard berasal dari data contoh.
        </p>
      </div>
    </footer>
  );
}
