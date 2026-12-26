"use client";

import { useEffect, type RefObject } from "react";

/**
 * Menyamakan tinggi elemen dengan area layar yang terlihat.
 * Saat keyboard HP terbuka, kolom tulis di dasar elemen jadi tetap berada di atasnya.
 */
export function useTinggiLayar(elemen: RefObject<HTMLElement | null>, setelah: () => void) {
  useEffect(() => {
    const layar = window.visualViewport;
    if (!layar) return;
    const atur = () => {
      // Abaikan saat pengguna memperbesar halaman dengan dua jari.
      if (!elemen.current || Math.abs(layar.scale - 1) > 0.01) return;
      elemen.current.style.setProperty("--tinggi-layar", `${layar.height}px`);
      elemen.current.style.setProperty("--geser-layar", `${layar.offsetTop}px`);
      setelah();
    };
    atur();
    layar.addEventListener("resize", atur);
    layar.addEventListener("scroll", atur);
    return () => {
      layar.removeEventListener("resize", atur);
      layar.removeEventListener("scroll", atur);
    };
  }, [elemen, setelah]);
}
