"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { api } from "./klien";

/** Daftar usulan agen (dipakai badge sidebar & panel persetujuan). */
export function useUsulan() {
  const { boleh } = useAuth();
  return useQuery({
    queryKey: ["proposals"],
    queryFn: () => api.agen.proposals(),
    enabled: boleh("agent:use"),
    placeholderData: keepPreviousData,
  });
}

export function useJumlahUsulan() {
  const kueri = useUsulan();
  return kueri.data?.counts.pending ?? 0;
}

export const useAkun = () => {
  const { boleh } = useAuth();
  return useQuery({ queryKey: ["akun"], queryFn: api.akun.list, enabled: boleh("accounts:view") });
};

export const usePaket = () => useQuery({ queryKey: ["paket"], queryFn: api.langganan.plans, staleTime: 5 * 60_000 });

export const useLangganan = () => {
  const { boleh } = useAuth();
  return useQuery({ queryKey: ["langganan"], queryFn: api.langganan.subscription, enabled: boleh("billing:manage") });
};

export const useTim = () => {
  const { boleh } = useAuth();
  return useQuery({ queryKey: ["tim"], queryFn: api.tim.list, enabled: boleh("team:manage") });
};

export const useLaporan = () => {
  const { boleh } = useAuth();
  return useQuery({ queryKey: ["laporan"], queryFn: api.laporan.list, enabled: boleh("reports:view") });
};

export const useRingkasan = (filter: { from: string; to: string; platform?: string }, aktif = true) => {
  const { boleh } = useAuth();
  return useQuery({
    queryKey: ["ringkasan", filter.from, filter.to, filter.platform ?? "all"],
    queryFn: () => api.dashboard.summary(filter),
    enabled: aktif && boleh("dashboard:view"),
  });
};
