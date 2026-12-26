"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LAMA_MS = 5000;

export const gerakDikurangi = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Posisi yang berjalan dari titik pertama ke titik terakhir. Tanpa animasi kalau pengguna mengurangi gerakan. */
export function useGerak(akhirAwal: number) {
  const [posisi, setPosisi] = useState(akhirAwal);
  const [jalan, setJalan] = useState(false);
  const bingkai = useRef(0);

  const henti = useCallback((di?: number) => {
    cancelAnimationFrame(bingkai.current);
    setJalan(false);
    if (di !== undefined) setPosisi(di);
  }, []);

  const mulai = useCallback((akhir: number, dari = 0) => {
    cancelAnimationFrame(bingkai.current);
    const lama = LAMA_MS * (1 - dari / akhir);
    let awal: number | null = null;
    const langkah = (waktu: number) => {
      awal ??= waktu;
      const bagian = Math.min(1, (waktu - awal) / lama);
      setPosisi(dari + (akhir - dari) * bagian);
      setJalan(bagian < 1);
      if (bagian < 1) bingkai.current = requestAnimationFrame(langkah);
    };
    bingkai.current = requestAnimationFrame(langkah);
  }, []);

  useEffect(() => {
    if (!gerakDikurangi()) mulai(akhirAwal);
    return () => cancelAnimationFrame(bingkai.current);
  }, [akhirAwal, mulai]);

  return { posisi, jalan, mulai, henti };
}
