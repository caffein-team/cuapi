"use client";

import { useSyncExternalStore } from "react";

const KUNCI = "cuapi-menu";
const pendengar = new Set<() => void>();

function langganan(panggil: () => void) {
  pendengar.add(panggil);
  window.addEventListener("storage", panggil);
  return () => {
    pendengar.delete(panggil);
    window.removeEventListener("storage", panggil);
  };
}

const baca = () => localStorage.getItem(KUNCI) !== "tutup";

/** Pilihan sidebar disimpan di browser dan tetap berlaku di semua halaman. */
export function useSidebarBuka() {
  const buka = useSyncExternalStore(langganan, baca, () => true);
  const ubah = () => {
    localStorage.setItem(KUNCI, buka ? "tutup" : "buka");
    pendengar.forEach((panggil) => panggil());
    // Tombolnya berpindah tempat, jadi fokus keyboard ikut dipindahkan.
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-tombol-sidebar]")?.focus());
  };
  return { buka, ubah };
}
