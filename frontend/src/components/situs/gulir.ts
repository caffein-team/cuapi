"use client";

import { useEffect } from "react";
import { gerakDikurangi } from "@/components/dashboard/gerak";

/** Memanggil `atur` paling banyak sekali per bingkai saat halaman digulir atau ukurannya berubah. */
export function useGulir(atur: (diam: boolean) => void) {
  useEffect(() => {
    let bingkai = 0;
    const minta = () => {
      bingkai ||= requestAnimationFrame(() => {
        bingkai = 0;
        atur(gerakDikurangi());
      });
    };
    minta();
    window.addEventListener("scroll", minta, { passive: true });
    window.addEventListener("resize", minta);
    return () => {
      cancelAnimationFrame(bingkai);
      window.removeEventListener("scroll", minta);
      window.removeEventListener("resize", minta);
    };
  }, [atur]);
}

export const layarLebar = () => window.innerWidth > 900;

export const batasi = (n: number, min: number, maks: number) => Math.max(min, Math.min(maks, n));
