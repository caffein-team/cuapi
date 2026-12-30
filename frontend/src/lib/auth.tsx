"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, bacaToken, simpanToken } from "@/lib/api/klien";
import type { AuthResponse, AuthUser, Tenant } from "@/lib/tipe";

type NilaiAuth = {
  user: AuthUser | null;
  tenant: Tenant | null;
  /** true setelah pengecekan sesi awal selesai. */
  siap: boolean;
  galat: string | null;
  masuk: (data: AuthResponse) => void;
  keluar: () => void;
  segarkan: () => Promise<void>;
  boleh: (izin: string) => boolean;
  muatUlangSesi: () => void;
};

const KonteksAuth = createContext<NilaiAuth | null>(null);

export function PenyediaAuth({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [siap, setSiap] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [putaran, setPutaran] = useState(0);
  const klien = useQueryClient();
  const router = useRouter();

  const bersihkan = useCallback(() => {
    simpanToken(null);
    setUser(null);
    setTenant(null);
    klien.clear();
  }, [klien]);

  useEffect(() => {
    let batal = false;
    const token = bacaToken();
    (async () => {
      try {
        const data = await (token ? api.auth.me() : null);
        if (batal || !data) return;
        setUser(data.user);
        setTenant(data.tenant);
        setGalat(null);
      } catch (err) {
        if (batal) return;
        if (err instanceof ApiError && err.status === 401) {
          bersihkan();
        } else {
          setGalat(err instanceof Error ? err.message : "Gagal memeriksa sesi.");
        }
      } finally {
        if (!batal) setSiap(true);
      }
    })();
    return () => {
      batal = true;
    };
  }, [putaran, bersihkan]);

  useEffect(() => {
    const saatSesiBerakhir = () => {
      bersihkan();
      setSiap(true);
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard")) {
        window.location.replace("/masuk?sesi=berakhir");
      }
    };
    window.addEventListener("cuapi:sesi-berakhir", saatSesiBerakhir);
    return () => window.removeEventListener("cuapi:sesi-berakhir", saatSesiBerakhir);
  }, [bersihkan]);

  const masuk = useCallback((data: AuthResponse) => {
    klien.clear();
    simpanToken(data.token);
    setUser(data.user);
    setTenant(data.tenant);
    setGalat(null);
    setSiap(true);
  }, [klien]);

  const keluar = useCallback(() => {
    bersihkan();
    setSiap(true);
    router.replace("/masuk");
  }, [bersihkan, router]);

  const segarkan = useCallback(async () => {
    try {
      const data = await api.auth.me();
      setUser(data.user);
      setTenant(data.tenant);
    } catch {
      // Biarkan sesi berjalan; galat ditampilkan oleh kueri halaman terkait.
    }
  }, []);

  const boleh = useCallback(
    (izin: string) => Boolean(user && (user.isTenantAdmin || user.permissions.includes(izin))),
    [user],
  );

  const muatUlangSesi = useCallback(() => {
    setSiap(false);
    setPutaran((n) => n + 1);
  }, []);

  const nilai = useMemo<NilaiAuth>(
    () => ({ user, tenant, siap, galat, masuk, keluar, segarkan, boleh, muatUlangSesi }),
    [user, tenant, siap, galat, masuk, keluar, segarkan, boleh, muatUlangSesi],
  );

  return <KonteksAuth.Provider value={nilai}>{children}</KonteksAuth.Provider>;
}

export function useAuth(): NilaiAuth {
  const nilai = useContext(KonteksAuth);
  if (!nilai) throw new Error("useAuth harus dipakai di dalam PenyediaAuth.");
  return nilai;
}
