"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { IdPlatform, KampanyeBaru, Keputusan, Profil } from "@/lib/tipe";
import { api } from "./klien";

export const useRingkasan = () => useQuery({ queryKey: ["ringkasan"], queryFn: api.ringkasan });
export const usePerformaIklan = () => useQuery({ queryKey: ["iklan"], queryFn: api.iklan });
export const useProduk = (id: string) => useQuery({ queryKey: ["produk", id], queryFn: () => api.produk(id) });
export const useAgen = () => useQuery({ queryKey: ["agen"], queryFn: api.agen });
export const useIntegrasi = () => useQuery({ queryKey: ["integrasi"], queryFn: api.integrasi });
export const useImpor = () => useQuery({ queryKey: ["impor"], queryFn: api.impor });
export const useProfil = () => useQuery({ queryKey: ["profil"], queryFn: api.profil });

/** Setiap perubahan membalas data terbaru, jadi cache cukup diganti tanpa memuat ulang. */
function useUbah<Masukan, Data>(kunci: string, ubah: (masukan: Masukan) => Promise<Data>) {
  const klien = useQueryClient();
  return useMutation({ mutationFn: ubah, onSuccess: (data) => klien.setQueryData([kunci], data) });
}

export const usePutuskanUsulan = () =>
  useUbah("agen", ({ id, keputusan }: { id: string; keputusan: Keputusan }) => api.putuskanUsulan(id, keputusan));

export const useHubungkan = () => useUbah("integrasi", (id: IdPlatform) => api.hubungkan(id));
export const useSinkronkan = () => useUbah("integrasi", (id: IdPlatform) => api.sinkronkan(id));
export const usePutuskanPlatform = () => useUbah("integrasi", (id: IdPlatform) => api.putuskanPlatform(id));
export const usePasangIklan = () => useUbah("integrasi", (kampanye: KampanyeBaru) => api.pasangIklan(kampanye));
export const useHentikanIklan = () => useUbah("integrasi", (id: string) => api.hentikanIklan(id));

export const useUnggahLaporan = () =>
  useUbah("impor", ({ berkas, marketplace }: { berkas: File; marketplace: string }) =>
    api.unggahLaporan(berkas, marketplace),
  );
export const useSimpanHpp = () =>
  useUbah("impor", ({ produkId, hpp }: { produkId: string; hpp: number }) => api.simpanHpp(produkId, hpp));

export const useSimpanProfil = () => useUbah("profil", (profil: Profil) => api.simpanProfil(profil));
