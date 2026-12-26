"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { BatangLaba, BatasIklan } from "@/components/bersama/batang";
import { Anggaran } from "@/components/dashboard/kartu-usulan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { contohAgen, contohIklan, contohProduk, contohRingkasan } from "@/lib/api/contoh";
import { rupiah, rupiahLaba } from "@/lib/format";
import { cn } from "@/lib/utils";
import { batasi, layarLebar, useGulir } from "./gulir";
import { DaftarCentang, JudulSeksi, WADAH } from "./potongan";

function Contoh({ judul, children }: { judul?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[10px] border bg-card p-5 text-sm leading-5 web:p-6">
      {judul && <p className="text-base leading-6 font-semibold">{judul}</p>}
      {children}
    </div>
  );
}

function Baris({ nama, children }: { nama: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b pb-2.5">
      <span className="text-muted-foreground">{nama}</span>
      <span className="font-semibold">{children}</span>
    </div>
  );
}

const { usulan } = contohAgen;
const kaos = contohProduk[0];
const biayaKaos = kaos.hpp + kaos.biayaMarketplace + kaos.kemasan + kaos.iklanPerPesanan;
const HARGA_BARU = 110_000;

const FITUR: { judul: string; keterangan: string; isi: string[]; contoh: ReactNode }[] = [
  {
    judul: "Tahu produk dan marketplace yang rugi",
    keterangan: "Penjualan ramai belum tentu untung. Cuapi memisahkan laba tiap produk dan marketplace.",
    isi: ["Laba dan margin per produk", "Rincian HPP dan biaya jual", "Pergerakan omzet harian"],
    contoh: (
      <Contoh judul="Laba per marketplace">
        <BatangLaba data={contohRingkasan.marketplace} />
      </Contoh>
    ),
  },
  {
    judul: "Minta usulan, lalu putuskan sendiri",
    keterangan: "Agen Cuapi menunjukkan data yang dipakai, alasan, dan risikonya.",
    isi: ["Usulan menunggu persetujuan", "Alasan dan risiko selalu tertulis", "Keputusan masuk catatan"],
    contoh: (
      <Contoh>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-base leading-6 font-semibold">{usulan.judul}</p>
            <p className="text-muted-foreground">{usulan.tempat}</p>
          </div>
          <Badge variant="awas">Perlu ditinjau</Badge>
        </div>
        <div className="grid gap-2.5 web:grid-cols-2">
          <Anggaran label="Anggaran lama" nilai={usulan.anggaranLama} />
          <Anggaran label="Anggaran baru" nilai={usulan.anggaranBaru} baru />
        </div>
        <p className="text-muted-foreground">Biaya iklan Rp41.000 per pesanan, lebih tinggi dari sisa Rp26.000 setelah biaya noniklan.</p>
      </Contoh>
    ),
  },
  {
    judul: "Tahu kapan iklan mulai merugikan",
    keterangan: "Biaya iklan per pesanan dibandingkan dengan sisa per unit sebelum iklan.",
    isi: ["ROAS tiap marketplace", "Batas aman per produk", "Peringatan saat lewat batas"],
    contoh: (
      <Contoh judul="Iklan per pesanan">
        <BatasIklan data={contohIklan.batasAman.map((p) => ({ ...p, nama: p.produk }))} />
      </Contoh>
    ),
  },
  {
    judul: "Coba harga baru sebelum mengubahnya",
    keterangan: "Pilih harga jual, lalu lihat perkiraan laba per unit.",
    isi: ["Biaya per unit ikut dihitung", "Rata-rata iklan ikut dihitung", "Harga toko tidak berubah"],
    contoh: (
      <Contoh judul="Kaos polos, per unit">
        <Baris nama="Harga sekarang">{rupiah(kaos.harga)}</Baris>
        <Baris nama="Hasil sekarang">
          <span className="text-destructive">{rupiahLaba(kaos.harga - biayaKaos)}</span>
        </Baris>
        <Baris nama="Harga baru">{rupiah(HARGA_BARU)}</Baris>
        <div className="rounded-lg bg-accent p-3 text-primary">
          <p className="text-xs leading-4">Perkiraan hasil baru</p>
          <p className="text-xl leading-7 font-semibold">{rupiahLaba(HARGA_BARU - biayaKaos)}</p>
        </div>
      </Contoh>
    ),
  },
  {
    judul: "Hubungkan sekali, data masuk otomatis",
    keterangan: "Sambungkan marketplace dan media iklan, lalu pasang iklan dari Cuapi.",
    isi: ["Shopee, Tokopedia, TikTok Shop", "Google Ads, Meta Ads, TikTok Ads", "Laporan CSV tetap bisa diunggah"],
    contoh: (
      <Contoh judul="Integrasi">
        {[
          ["Shopee", "Marketplace"],
          ["Tokopedia", "Marketplace"],
          ["Meta Ads", "Media iklan"],
        ].map(([nama, jenis]) => (
          <Baris
            key={nama}
            nama={
              <span className="flex flex-col">
                <span className="font-semibold text-foreground">{nama}</span>
                <span className="text-xs leading-4">{jenis}</span>
              </span>
            }
          >
            <Badge variant="untung">Terhubung</Badge>
          </Baris>
        ))}
      </Contoh>
    ),
  },
];

/**
 * Di desktop bagian ini menempel di layar, dan guliran ke bawah menggeser kartu ke samping.
 * Di HP, atau saat pengguna mengurangi gerakan, kartu digeser manual.
 */
export function Fitur() {
  const seksi = useRef<HTMLElement>(null);
  const rel = useRef<HTMLDivElement>(null);
  const maju = useRef<HTMLDivElement>(null);
  const menempel = useRef(false);
  const [tempel, setTempel] = useState(false);
  const [tepi, setTepi] = useState<"awal" | "akhir" | null>("awal");

  const atur = useCallback((diam: boolean) => {
    const s = seksi.current;
    const r = rel.current;
    if (!s || !r) return;
    const maks = Math.max(1, r.scrollWidth - r.clientWidth);
    const tinggi = window.innerHeight;
    const pin = !diam && layarLebar() && tinggi >= 620 && tinggi <= 1400;
    menempel.current = pin;
    setTempel(pin);
    s.style.height = pin ? `${tinggi + maks}px` : "";
    if (pin) r.scrollLeft = batasi(-s.getBoundingClientRect().top, 0, maks);

    const x = r.scrollLeft;
    const bagian = 1 / FITUR.length;
    if (maju.current) maju.current.style.transform = `scaleX(${bagian + (1 - bagian) * Math.min(1, x / maks)})`;
    setTepi(x < 2 ? "awal" : x > maks - 2 ? "akhir" : null);

    const tengah = r.getBoundingClientRect().left + r.clientWidth / 2;
    r.querySelectorAll<HTMLElement>("[data-datar]").forEach((contoh) => {
      const kartu = contoh.closest("article")?.getBoundingClientRect();
      const geser = kartu && pin ? batasi((kartu.left + kartu.width / 2 - tengah) * 0.05, -28, 28) : 0;
      contoh.style.transform = geser ? `translateX(${geser.toFixed(1)}px)` : "";
    });
  }, []);
  useGulir(atur);

  const geser = (arah: 1 | -1) => {
    const r = rel.current;
    if (!r) return;
    const maks = r.scrollWidth - r.clientWidth;
    const kartu = [...r.children] as HTMLElement[];
    const titik = kartu.map((k) => Math.min(maks, k.offsetLeft - kartu[0].offsetLeft));
    const x = r.scrollLeft;
    const ke = arah > 0 ? (titik.find((t) => t > x + 4) ?? maks) : (titik.findLast((t) => t < x - 4) ?? 0);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (menempel.current) window.scrollBy({ top: ke - x, behavior });
    else r.scrollTo({ left: ke, behavior });
  };

  return (
    <section id="fitur" ref={seksi}>
      <div className={cn("overflow-hidden", tempel ? "sticky top-0 flex h-screen flex-col justify-center" : "py-12 web:py-18")}>
        <div className={cn(WADAH, "flex flex-col items-stretch gap-6 web:flex-row web:items-end web:justify-between")}>
          <JudulSeksi judul="Lihat laba dan penyebabnya di satu tempat" keterangan="Dari laporan penjualan sampai keputusan iklan, hitungannya sama." />
          <div className="flex shrink-0 items-center gap-2">
            <div aria-hidden="true" className="mr-2 h-1 w-30 overflow-hidden rounded-full bg-border">
              <div ref={maju} className="h-1 origin-left bg-primary" style={{ transform: `scaleX(${1 / FITUR.length})` }} />
            </div>
            <Button type="button" variant="outline" size="icon" aria-label="Fitur sebelumnya" disabled={tepi === "awal"} onClick={() => geser(-1)}>
              <ArrowLeft aria-hidden="true" />
            </Button>
            <Button type="button" variant="outline" size="icon" aria-label="Fitur berikutnya" disabled={tepi === "akhir"} onClick={() => geser(1)}>
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div
          ref={rel}
          role="region"
          aria-label="Daftar fitur, geser ke samping"
          tabIndex={0}
          onScroll={() => !menempel.current && atur(false)}
          className={cn(
            "relative mt-7 flex gap-5 px-4 pt-1 pb-2 [scrollbar-width:none] -outline-offset-3 web:px-[max(36px,calc((100vw-1136px)/2))]",
            tempel ? "overflow-x-hidden" : "snap-x snap-proximity scroll-px-4 overflow-x-auto web:scroll-px-[max(36px,calc((100vw-1136px)/2))]",
          )}
        >
          {FITUR.map((f) => (
            <article key={f.judul} className="w-[min(880px,86vw)] shrink-0 snap-start overflow-hidden rounded-2xl border bg-card p-5 web:p-7">
              <div className="flex h-full flex-col gap-6 web:flex-row web:items-center web:gap-9">
                <div className="flex min-w-0 flex-col gap-3.5 web:flex-1">
                  <h3 className="text-2xl leading-8 font-semibold text-balance">{f.judul}</h3>
                  <p className="text-muted-foreground">{f.keterangan}</p>
                  <DaftarCentang isi={f.isi} />
                </div>
                <div data-datar className="min-w-0 web:flex-1">{f.contoh}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
