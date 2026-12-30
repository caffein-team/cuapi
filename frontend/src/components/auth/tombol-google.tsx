"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { GOOGLE_CLIENT_ID } from "@/lib/konfigurasi";

type AkunGoogle = {
  initialize: (cfg: { client_id: string; callback: (res: { credential?: string }) => void }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: AkunGoogle } };
  }
}

export function IkonGoogle() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.75h3.56c2.08-1.92 3.28-4.74 3.28-8.08Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.75c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.12a6.6 6.6 0 0 1 0-4.24V7.04H2.18a11 11 0 0 0 0 9.92l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

/** Tombol Google Identity Services resmi. Bila belum dikonfigurasi, tampil tombol biasa dengan penjelasan. */
export function TombolGoogle({
  onCredential,
  onGagal,
  teks = "Lanjutkan dengan Google",
}: {
  onCredential: (credential: string) => void;
  onGagal?: (pesan: string) => void;
  teks?: string;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const [siap, setSiap] = useState(false);
  const callbackRef = useRef(onCredential);
  const gagalRef = useRef(onGagal);
  useEffect(() => {
    callbackRef.current = onCredential;
    gagalRef.current = onGagal;
  }, [onCredential, onGagal]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let batal = false;

    const tampil = () => {
      if (batal || !window.google || !wadah.current) return;
      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (res) => {
            if (res.credential) callbackRef.current(res.credential);
            else gagalRef.current?.("Tidak menerima kredensial dari Google. Coba lagi.");
          },
        });
        wadah.current.innerHTML = "";
        window.google.accounts.id.renderButton(wadah.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          locale: "id",
          width: Math.max(220, Math.min(400, wadah.current.clientWidth || 320)),
        });
        setSiap(true);
      } catch {
        gagalRef.current?.("Tombol Google gagal ditampilkan.");
      }
    };

    if (window.google?.accounts?.id) {
      tampil();
      return () => {
        batal = true;
      };
    }

    const ada = document.querySelector<HTMLScriptElement>('script[data-cuapi-gis="true"]');
    if (ada) {
      if (ada.dataset.muat === "gagal") {
        gagalRef.current?.("Skrip Google Identity gagal dimuat. Periksa koneksi internet.");
        return;
      }
      ada.addEventListener("load", tampil);
      return () => {
        batal = true;
        ada.removeEventListener("load", tampil);
      };
    }

    const skrip = document.createElement("script");
    skrip.src = "https://accounts.google.com/gsi/client";
    skrip.async = true;
    skrip.defer = true;
    skrip.dataset.cuapiGis = "true";
    skrip.addEventListener("load", () => {
      skrip.dataset.muat = "ok";
      tampil();
    });
    skrip.addEventListener("error", () => {
      skrip.dataset.muat = "gagal";
      gagalRef.current?.("Skrip Google Identity gagal dimuat. Periksa koneksi internet.");
    });
    document.head.appendChild(skrip);
    return () => {
      batal = true;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() =>
          toast.info("Login Google belum dikonfigurasi", {
            description: "Isi NEXT_PUBLIC_GOOGLE_CLIENT_ID di frontend dan GOOGLE_CLIENT_ID di backend untuk mengaktifkannya.",
          })
        }
      >
        <IkonGoogle />
        {teks}
      </Button>
    );
  }

  return (
    <div className="flex min-h-11 w-full justify-center overflow-hidden rounded-lg">
      <div ref={wadah} className={siap ? "w-full [&>div]:!w-full" : "hidden"} />
      {!siap && (
        <Button type="button" variant="outline" className="w-full" disabled>
          <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          Memuat Google…
        </Button>
      )}
    </div>
  );
}
