"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Kerangka } from "@/components/dashboard/kerangka";
import { TampilanRingkasan } from "@/components/dashboard/tampilan-ringkasan";
import { Button } from "@/components/ui/button";
import { contohRingkasan } from "@/lib/api/contoh";
import { cn } from "@/lib/utils";
import { layarLebar, useGulir } from "./gulir";
import { JudulUtama, WADAH } from "./potongan";

const LEBAR_PRATINJAU = 1280;
const LEBAR_SIDEBAR = 232;

/** Batang latar. `gerak` menentukan seberapa jauh batang tertinggal saat halaman digulir. */
const BATANG = [
  { kiri: 1, tinggi: 560, gerak: 0.1, terang: 0.035 },
  { kiri: 15, tinggi: 700, gerak: 0.34, terang: 0.05 },
  { kiri: 29, tinggi: 620, gerak: 0.1, terang: 0.035 },
  { kiri: 43, tinggi: 780, gerak: 0.34, terang: 0.05 },
  { kiri: 57, tinggi: 690, gerak: 0.1, terang: 0.035 },
  { kiri: 71, tinggi: 860, gerak: 0.34, terang: 0.05 },
  { kiri: 85, tinggi: 940, gerak: 0.1, terang: 0.04 },
];

function Pratinjau() {
  const bingkai = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(1136);

  useEffect(() => {
    if (!bingkai.current) return;
    const pengamat = new ResizeObserver(([e]) => setLebar(e.contentRect.width));
    pengamat.observe(bingkai.current);
    return () => pengamat.disconnect();
  }, []);

  // Di HP, sidebar digeser keluar supaya angkanya tetap terbaca.
  const transform = lebar < 700 ? `scale(0.5) translateX(-${LEBAR_SIDEBAR}px)` : `scale(${lebar / LEBAR_PRATINJAU})`;
  return (
    <div
      ref={bingkai}
      role="img"
      aria-label="Dashboard Cuapi: laba Rp5.280.000, omzet Rp82.000.000, biaya iklan Rp17.200.000, dan grafik pergerakan omzet"
      className="relative h-[380px] w-full overflow-hidden rounded-[14px] border bg-background text-foreground shadow-[0_18px_40px_rgba(0,0,0,0.18)] min-[732px]:aspect-[1280/1000] min-[732px]:h-auto min-[732px]:max-h-[660px]"
    >
      <div inert aria-hidden="true" className="absolute top-0 left-0 origin-top-left" style={{ width: LEBAR_PRATINJAU, transform }}>
        <Kerangka pratinjau>
          <TampilanRingkasan data={contohRingkasan} />
        </Kerangka>
      </div>
    </div>
  );
}

export function Hero() {
  const hero = useRef<HTMLElement>(null);

  useGulir(
    useCallback((diam) => {
      const el = hero.current;
      if (!el) return;
      const turun = diam ? 0 : Math.min(el.offsetHeight, Math.max(0, -el.getBoundingClientRect().top));
      el.querySelectorAll<HTMLElement>("[data-gerak]").forEach((lapis) => {
        const laju = Number((!layarLebar() && lapis.dataset.gerakHp) || lapis.dataset.gerak);
        lapis.style.transform = turun ? `translateY(${(turun * laju).toFixed(1)}px)` : "";
      });
    }, []),
  );

  return (
    <section ref={hero} className="relative text-band-foreground">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 bottom-[260px] overflow-hidden bg-band">
        {BATANG.map((b) => (
          <div
            key={b.kiri}
            data-gerak={b.gerak}
            className="absolute -bottom-40 w-[9%] rounded-t-lg"
            style={{ left: `${b.kiri}%`, height: b.tinggi, background: `rgba(255,255,255,${b.terang})` }}
          />
        ))}
      </div>
      <div className={cn(WADAH, "relative flex flex-col gap-11 pt-16")}>
        <div data-gerak="0.16" data-gerak-hp="0.08" className="mx-auto flex max-w-[780px] flex-col items-center gap-5 text-center [--ring:#ffffff]">
          <JudulUtama>Omzet toko naik, tapi untungnya ke mana?</JudulUtama>
          <p className="max-w-[640px] text-lg leading-7 text-band-redup">
            Cuapi menghitung laba bersih Shopee, Tokopedia, dan TikTok Shop setelah HPP, biaya marketplace, dan iklan. Agennya
            mengusulkan perbaikan, Anda yang memutuskan.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 self-stretch *:flex-auto web:*:flex-none">
            <Button asChild size="lg" className="border-white bg-white text-[#0b3b2e] hover:bg-white/90">
              <Link href="/dashboard">Coba dengan data contoh</Link>
            </Button>
            <Button asChild size="lg" className="border-band-redup bg-transparent text-white hover:bg-white/12">
              <a href="#fitur">Lihat fitur</a>
            </Button>
          </div>
        </div>
        <Pratinjau />
      </div>
    </section>
  );
}
