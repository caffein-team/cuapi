"use client";

import { ArrowLeft, ChartNoAxesColumn, Check, ChevronDown, Clock, FileText, PanelRightOpen, Send, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TombolTema } from "@/components/bersama/tombol-tema";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAgen } from "@/lib/api/hooks";
import { api } from "@/lib/api/klien";
import { API_URL } from "@/lib/konfigurasi";
import type { Catatan, JawabanAgen } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { gerakDikurangi } from "./gerak";
import { Halaman } from "./halaman";
import { GagalMuat, JudulKartu, Memuat } from "./kartu";
import { KartuUsulan } from "./kartu-usulan";
import { useTinggiLayar } from "./layar-keyboard";

type Pesan = { id: number; tanya: string; balasan?: JawabanAgen; galat?: string };

const CONTOH = ["Produk mana yang paling rugi?", "Marketplace mana paling untung?", "Bagaimana jika harga dinaikkan?"];
const LANGKAH = ["Cocokkan penjualan dan biaya produk", "Bandingkan iklan per pesanan", "Siapkan usulan pengurangan anggaran"];
const SUMBER = [
  ["Laporan penjualan", "Shopee, Tokopedia, TikTok Shop"],
  ["Laporan iklan", "Biaya dan jumlah pesanan"],
  ["HPP produk", "Kaos polos · Rp55.000 per unit"],
];

function AvatarAgen({ besar }: { besar?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground", besar ? "size-10" : "size-8")}>
      <ChartNoAxesColumn className={besar ? "size-5" : "size-4"} />
    </span>
  );
}

function BubbleAnda({ children, waktu }: { children: ReactNode; waktu: string }) {
  return (
    <div className="flex justify-end">
      <div className="flex max-w-[78%] flex-col items-end gap-1">
        <span className="sr-only">Anda:</span>
        <p className="rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-primary-foreground [overflow-wrap:anywhere]">{children}</p>
        <span className="text-xs leading-4 text-muted-foreground">{waktu}</span>
      </div>
    </div>
  );
}

/** Avatar dan jam hanya tampil di bubble terakhir dari satu rangkaian jawaban. */
function BubbleAgen({ children, waktu, lebar }: { children: ReactNode; waktu?: string; lebar?: boolean }) {
  return (
    <div className="flex items-end gap-2">
      <div className={waktu ? "mb-5" : undefined}>{waktu ? <AvatarAgen /> : <span className="block size-8" />}</div>
      <div className={cn("flex min-w-0 flex-col items-start gap-1", lebar ? "max-w-[580px] flex-1" : "max-w-[85%]")}>
        <span className="sr-only">Agen Cuapi:</span>
        <div className="flex max-w-full flex-col gap-2.5 rounded-2xl rounded-bl-sm border bg-card px-3.5 py-3 [overflow-wrap:anywhere]">{children}</div>
        {waktu && <span className="text-xs leading-4 text-muted-foreground">{waktu}</span>}
      </div>
    </div>
  );
}

function Mengetik() {
  return (
    <span role="status" className="flex min-h-[22px] items-center gap-1">
      <span className="sr-only">Agen sedang mengetik</span>
      {[0, 150, 300].map((jeda) => (
        <span key={jeda} className="size-[7px] animate-[titik_1s_infinite] rounded-full bg-muted-foreground" style={{ animationDelay: `${jeda}ms` }} />
      ))}
    </span>
  );
}

function Lipatan({ judul, keterangan, buka, ubah, children }: {
  judul: string;
  keterangan: string;
  buka: boolean;
  ubah: (buka: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Collapsible open={buka} onOpenChange={ubah} className="rounded-[10px] border bg-card text-[15px] leading-[22px]">
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 rounded-[10px] px-4 py-3 text-left lebar:px-6 lebar:py-4.5">
        <JudulKartu judul={judul} keterangan={keterangan} />
        <ChevronDown aria-hidden="true" className="size-[18px] shrink-0 transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-4 pb-2 lebar:px-6 lebar:pb-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}

export function HalamanAgen() {
  const { data, error, refetch } = useAgen();
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [isi, setIsi] = useState("");
  const [kosong, setKosong] = useState(false);
  const [catatanBuka, setCatatanBuka] = useState(true);
  const [sumberBuka, setSumberBuka] = useState(true);

  const wadah = useRef<HTMLDivElement>(null);
  const obrolan = useRef<HTMLDivElement>(null);
  const ujung = useRef<HTMLDivElement>(null);
  const diDasar = useRef(true);
  const nomor = useRef(0);

  /** Di HP hanya isi chat yang bergulir. Di desktop seluruh halaman yang bergulir. */
  const kotakGulir = () => {
    const kotak = obrolan.current;
    return kotak && getComputedStyle(kotak).overflowY === "auto" ? kotak : null;
  };

  const keDasar = useCallback((halus: boolean) => {
    const behavior = halus && !gerakDikurangi() ? "smooth" : "auto";
    requestAnimationFrame(() => {
      const kotak = kotakGulir();
      if (kotak) kotak.scrollTo({ top: kotak.scrollHeight, behavior });
      else if (halus) ujung.current?.scrollIntoView({ block: "end", behavior });
    });
  }, []);

  useTinggiLayar(
    wadah,
    useCallback(() => {
      if (diDasar.current) keDasar(false);
    }, [keDasar]),
  );

  useEffect(() => {
    if (data) keDasar(false);
    // Hanya saat percakapan pertama kali tampil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(data), keDasar]);

  const tanya = async (teks: string) => {
    const id = ++nomor.current;
    const jawab = (hasil: Partial<Pesan>) => {
      setPesan((lama) => lama.map((p) => (p.id === id ? { ...p, ...hasil } : p)));
      keDasar(true);
    };
    setIsi("");
    setKosong(false);
    setPesan((lama) => [...lama, { id, tanya: teks }]);
    keDasar(true);
    try {
      jawab({ balasan: await api.tanyaAgen(teks) });
    } catch (e) {
      jawab({ galat: e instanceof Error ? e.message : "Agen belum bisa menjawab. Kirim ulang pertanyaan Anda." });
    }
  };

  const kirim = (e: FormEvent) => {
    e.preventDefault();
    const teks = isi.trim();
    if (teks) void tanya(teks);
    else setKosong(true);
  };

  const detail = (catatan: Catatan[]) => (
    <>
      <Lipatan judul="Catatan aktivitas" keterangan="Riwayat tindakan pada usulan" buka={catatanBuka} ubah={setCatatanBuka}>
        <ol>
          {catatan.map((c) => (
            <li key={c.id} className="flex gap-3 border-t py-3">
              <Clock aria-hidden="true" className="mt-[3px] size-4 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{c.kegiatan}</span>
                <span className="text-sm leading-5 text-muted-foreground">
                  {c.pelaku}, {c.waktu}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </Lipatan>
      <Lipatan judul="Data yang dipakai" keterangan="Periode 1–28 Juni 2026" buka={sumberBuka} ubah={setSumberBuka}>
        <ul>
          {SUMBER.map(([nama, isiSumber]) => (
            <li key={nama} className="flex items-center gap-2.5 border-t py-3">
              <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <FileText className="size-4" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">{nama}</span>
                <span className="text-xs leading-4 text-muted-foreground">{isiSumber}</span>
              </span>
            </li>
          ))}
        </ul>
      </Lipatan>
    </>
  );

  return (
    <Halaman judul="Tanya Agen" keterangan="Tanyakan soal laba, iklan, dan performa produk Anda." kepalaTersembunyiDiHp>
      {!data ? (
        <div className="p-4 lebar:p-0">
          {error ? (
            <GagalMuat pesan={error.message} ulangi={() => void refetch()}>
              <Button asChild variant="outline" className="lebar:hidden">
                <Link href="/dashboard">Kembali ke Ringkasan</Link>
              </Button>
            </GagalMuat>
          ) : (
            <Memuat kartu={2} />
          )}
        </div>
      ) : (
        <div
          ref={wadah}
          className="relative top-(--geser-layar,0) flex h-(--tinggi-layar,100dvh) lebar:static lebar:h-auto lebar:items-start lebar:gap-5"
        >
          <section
            aria-label="Percakapan dengan Agen Cuapi"
            className="flex min-w-0 flex-1 flex-col bg-card lebar:flex-740 lebar:rounded-[10px] lebar:border"
          >
            <div className="flex shrink-0 items-center gap-3 border-b px-3 py-2 lebar:px-5 lebar:py-4">
              <Link href="/dashboard" aria-label="Kembali ke Ringkasan" className="-mr-2 -ml-1 inline-flex size-11 items-center justify-center rounded-lg lebar:hidden">
                <ArrowLeft aria-hidden="true" className="size-[22px]" />
              </Link>
              <AvatarAgen besar />
              <div>
                <h2 className="text-base leading-[22px] font-semibold">Agen Cuapi</h2>
                <p className="text-[13px] leading-[18px] text-muted-foreground">
                  {API_URL ? "Asisten analisis laba" : (
                    <>
                      <span className="hidden lebar:inline">Asisten analisis laba</span>
                      <span className="lebar:hidden">Data contoh</span>
                    </>
                  )}
                </p>
              </div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button type="button" variant="outline" className="ml-auto px-3 lebar:hidden">
                    <PanelRightOpen aria-hidden="true" className="size-[18px]" />
                    Detail
                  </Button>
                </SheetTrigger>
                <SheetContent showCloseButton={false} className="w-[88%]! max-w-[340px]! gap-3 overflow-y-auto overscroll-contain bg-background px-4 pt-3 pb-6">
                  <div className="flex items-center gap-2">
                    <SheetTitle className="mr-auto text-lg leading-[26px] font-semibold">Detail percakapan</SheetTitle>
                    <TombolTema ringkas />
                    <SheetClose asChild>
                      <Button type="button" variant="outline" size="icon" aria-label="Tutup detail">
                        <X aria-hidden="true" />
                      </Button>
                    </SheetClose>
                  </div>
                  <SheetDescription className="sr-only">Catatan aktivitas dan data yang dipakai agen.</SheetDescription>
                  {detail(data.catatan)}
                </SheetContent>
              </Sheet>
            </div>

            <div
              ref={obrolan}
              onScroll={(e) => {
                const k = e.currentTarget;
                diDasar.current = k.scrollHeight - k.scrollTop - k.clientHeight < 80;
              }}
              className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-background px-3 py-4 *:shrink-0 lebar:overflow-visible lebar:p-5"
            >
              <p className="text-center text-[13px] leading-[18px] text-muted-foreground">28 Juni 2026</p>
              <BubbleAnda waktu="10.11">Kenapa Kaos polos rugi padahal penjualannya cukup tinggi?</BubbleAnda>
              <BubbleAgen>
                <p>
                  Iklan TikTok Shop menghabiskan Rp41.000 per pesanan, sedangkan sisa setelah biaya noniklan hanya Rp26.000 per unit.
                </p>
              </BubbleAgen>
              <BubbleAgen>
                <p className="font-semibold">Yang sudah saya kerjakan</p>
                <ul className="flex flex-col gap-1.5">
                  {LANGKAH.map((l) => (
                    <li key={l} className="flex items-center gap-2 text-muted-foreground">
                      <Check aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                      {l}
                    </li>
                  ))}
                </ul>
              </BubbleAgen>
              <BubbleAgen waktu="10.15" lebar>
                <KartuUsulan usulan={data.usulan} />
              </BubbleAgen>

              <div aria-live="polite" className="flex flex-col gap-3">
                {pesan.map((p) => (
                  <div key={p.id} className="flex flex-col gap-3">
                    <BubbleAnda waktu="Baru saja">{p.tanya}</BubbleAnda>
                    <BubbleAgen waktu="Baru saja">
                      {p.balasan ? (
                        <>
                          <p>{p.balasan.jawaban}</p>
                          {p.balasan.tautan && (
                            <Button asChild variant="outline">
                              <Link href={p.balasan.tautan.tujuan}>{p.balasan.tautan.label}</Link>
                            </Button>
                          )}
                        </>
                      ) : p.galat ? (
                        <p className="text-destructive">{p.galat}</p>
                      ) : (
                        <Mengetik />
                      )}
                    </BubbleAgen>
                  </div>
                ))}
              </div>

              <div role="group" aria-label="Contoh pertanyaan" className="flex flex-wrap justify-end gap-2 pt-1">
                {CONTOH.map((teks) => (
                  <Button
                    key={teks}
                    type="button"
                    variant="outline"
                    className="rounded-full border-primary text-primary hover:bg-accent"
                    onClick={() => void tanya(teks)}
                  >
                    {teks}
                  </Button>
                ))}
              </div>
              <div ref={ujung} className="h-0 scroll-mb-28" />
            </div>

            <form
              onSubmit={kirim}
              className="flex shrink-0 flex-col gap-1.5 border-t bg-card px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] lebar:sticky lebar:bottom-0 lebar:z-10 lebar:rounded-b-[10px] lebar:px-4 lebar:py-3"
            >
              <div className="flex gap-2">
                <Input
                  aria-label="Tulis pesan"
                  aria-invalid={kosong}
                  aria-describedby={kosong ? "pesan-kosong" : undefined}
                  placeholder="Tulis pesan"
                  autoComplete="off"
                  enterKeyHint="send"
                  value={isi}
                  onChange={(e) => {
                    setIsi(e.target.value);
                    setKosong(false);
                  }}
                  onFocus={() => {
                    if (kotakGulir()) keDasar(true);
                  }}
                  className="flex-1 rounded-full px-4.5"
                />
                {/* preventDefault menjaga fokus tetap di kolom tulis, jadi keyboard HP tidak tertutup. */}
                <Button type="submit" size="icon" aria-label="Kirim pesan" className="rounded-full" onMouseDown={(e) => e.preventDefault()}>
                  <Send aria-hidden="true" />
                </Button>
              </div>
              {kosong && <p id="pesan-kosong" role="alert" className="pl-4.5 text-destructive">Tulis pesan dulu.</p>}
            </form>
          </section>

          <aside aria-label="Detail percakapan" className="hidden min-w-0 flex-380 flex-col gap-5 lebar:flex">
            {detail(data.catatan)}
          </aside>
        </div>
      )}
    </Halaman>
  );
}
