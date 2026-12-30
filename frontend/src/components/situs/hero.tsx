import {
  ArrowRight,
  CreditCard,
  FileText,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Plug,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/bersama/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { JudulUtama, WADAH } from "./potongan";

const MENU = [
  { nama: "Ringkasan", Ikon: LayoutDashboard, aktif: true },
  { nama: "Akun Iklan", Ikon: Plug },
  { nama: "Kampanye", Ikon: Megaphone },
  { nama: "Agen AI", Ikon: MessageCircle, lencana: 2 },
  { nama: "Laporan", Ikon: FileText },
  { nama: "Tim & Peran", Ikon: Users },
  { nama: "Langganan", Ikon: CreditCard },
];

const KPI = [
  { label: "Belanja Iklan", nilai: "Rp42,8 jt", delta: "+8,4%", naik: true },
  { label: "Nilai Konversi", nilai: "Rp128,4 jt", delta: "+14,2%", naik: true },
  { label: "ROAS", nilai: "3,0x", delta: "+5,3%", naik: true },
  { label: "Konversi", nilai: "1.284", delta: "+11,8%", naik: true },
];

const PLATFORM = [
  { nama: "Meta Ads", porsi: 46, roas: "3,4x", warna: "var(--primary)" },
  { nama: "Google Ads", porsi: 31, roas: "2,9x", warna: "var(--omzet)" },
  { nama: "TikTok Ads", porsi: 23, roas: "2,4x", warna: "var(--iklan)" },
];

const USULAN = [
  {
    aksi: "Jeda kampanye",
    judul: "Prospek Jakarta — Q4",
    alasan: "ROAS 0,6x di bawah target, belanja Rp6,2 jt dalam 14 hari.",
    nada: "text-destructive bg-rugi-lembut",
  },
  {
    aksi: "Naikkan anggaran 20%",
    judul: "Retargeting Google — Katalog",
    alasan: "ROAS 4,8x dengan utilisasi anggaran 98%.",
    nada: "text-accent-foreground bg-accent",
  },
];

/** Pratinjau dashboard statis untuk hero — tidak memanggil API, hanya ilustrasi tampilan produk. */
function PratinjauDashboard() {
  return (
    <div
      role="img"
      aria-label="Pratinjau dashboard Cuapi: belanja iklan Rp42,8 juta, nilai konversi Rp128,4 juta, ROAS 3,0x, grafik tren harian, perbandingan Meta, Google, dan TikTok Ads, serta dua usulan agen AI yang menunggu persetujuan."
      className="overflow-hidden rounded-[14px] border bg-background text-foreground shadow-[0_18px_40px_rgba(0,0,0,0.18)]"
    >
      <div aria-hidden="true" inert className="@container/dashboard flex bg-background text-left">
        <aside className="hidden w-[208px] shrink-0 flex-col gap-0.5 border-r bg-sidebar px-3 py-4 text-sidebar-foreground lebar:flex">
          <div className="flex items-center gap-2 px-2 pb-4">
            <Logo />
          </div>
          {MENU.map(({ nama, Ikon, aktif, lencana }) => (
            <span
              key={nama}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] leading-5",
                aktif ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground",
              )}
            >
              <Ikon className="size-4 shrink-0" />
              <span className="flex-1">{nama}</span>
              {lencana ? (
                <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#f0a94a] px-1 text-[10px] font-bold text-[#16202e]">
                  {lencana}
                </span>
              ) : null}
            </span>
          ))}
          <span className="mt-auto flex items-center gap-2 p-2">
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#0b3b2e]">NC</span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[12px] leading-4 font-semibold">Nusantara Creative</span>
              <span className="truncate text-[10px] leading-3.5 text-muted-foreground">Admin perusahaan</span>
            </span>
          </span>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-3.5 lebar:gap-4 lebar:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <p className="text-[17px] leading-6 font-semibold tracking-[-0.01em] lebar:text-[19px]">Ringkasan</p>
              <p className="text-[11px] leading-4 text-muted-foreground lebar:text-[12px]">Meta, Google, dan TikTok dalam satu tampilan.</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-md border bg-card px-2 py-1 text-[10px] font-medium text-muted-foreground">Mode demo</span>
              <span className="rounded-md border bg-card px-2 py-1 text-[10px] font-medium text-muted-foreground">30 hari terakhir</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 luas:grid-cols-4">
            {KPI.map((k) => (
              <div key={k.label} className="flex min-w-0 flex-col gap-1 rounded-xl border bg-card p-3">
                <span className="text-[11px] leading-4 font-medium text-muted-foreground">{k.label}</span>
                <span className="text-[17px] leading-6 font-bold tracking-[-0.02em] break-words lebar:text-[20px] lebar:leading-7">{k.nilai}</span>
                <span className="inline-flex items-center gap-1 text-[10px] leading-4 text-muted-foreground">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-px font-semibold text-accent-foreground">
                    <TrendingUp className="size-2.5" />
                    {k.delta}
                  </span>
                  vs 30 hari sebelumnya
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] leading-5 font-semibold">Tren harian</span>
              <span className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3 rounded bg-primary" /> Nilai konversi
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3 rounded" style={{ background: "var(--iklan)" }} /> Belanja iklan
                </span>
              </span>
            </div>
            <svg viewBox="0 0 640 150" preserveAspectRatio="none" className="h-28 w-full lebar:h-32" role="presentation">
              <defs>
                <linearGradient id="heroIsiNilai" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="heroIsiBelanja" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--iklan)" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="var(--iklan)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[20, 55, 90, 125].map((y) => (
                <line key={y} x1="0" x2="640" y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 4" strokeWidth="1" />
              ))}
              <path
                d="M0,112 C40,104 62,96 96,100 C128,104 152,72 190,78 C228,84 250,58 290,62 C330,66 352,42 392,48 C430,54 458,28 500,34 C540,40 566,18 606,22 C622,24 632,18 640,14 L640,150 L0,150 Z"
                fill="url(#heroIsiNilai)"
              />
              <path
                d="M0,112 C40,104 62,96 96,100 C128,104 152,72 190,78 C228,84 250,58 290,62 C330,66 352,42 392,48 C430,54 458,28 500,34 C540,40 566,18 606,22 C622,24 632,18 640,14"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M0,132 C50,126 76,128 112,118 C150,108 176,112 214,98 C250,86 282,92 318,84 C356,76 384,82 420,68 C456,56 488,64 524,52 C560,42 600,48 640,38 L640,150 L0,150 Z"
                fill="url(#heroIsiBelanja)"
              />
              <path
                d="M0,132 C50,126 76,128 112,118 C150,108 176,112 214,98 C250,86 282,92 318,84 C356,76 384,82 420,68 C456,56 488,64 524,52 C560,42 600,48 640,38"
                fill="none"
                stroke="var(--iklan)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M0,96 C70,90 110,102 170,82 C230,64 290,78 350,58 C410,40 470,56 530,36 C570,24 610,30 640,22"
                fill="none"
                stroke="var(--omzet)"
                strokeWidth="1.75"
                strokeDasharray="6 5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>

          <div className="grid gap-3.5 lebar:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
            <div className="flex min-w-0 flex-col gap-2.5 rounded-xl border bg-card p-3.5">
              <span className="text-[13px] leading-5 font-semibold">Kontribusi platform</span>
              <div className="flex flex-col gap-2.5">
                {PLATFORM.map((p) => (
                  <div key={p.nama} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] leading-4">
                      <span className="font-medium">{p.nama}</span>
                      <span className="text-muted-foreground">
                        {p.porsi}% belanja · <span className="font-semibold text-foreground">ROAS {p.roas}</span>
                      </span>
                    </div>
                    <span className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full" style={{ width: `${p.porsi}%`, background: p.warna }} />
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-auto flex items-center gap-2 border-t pt-2.5 text-[10px] leading-4 text-muted-foreground">
                <Wallet className="size-3.5 shrink-0 text-primary" />
                Total belanja Rp42,8 jt dari 6 akun iklan aktif.
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-awas-garis bg-awas/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] leading-5 font-semibold">
                  <Sparkles className="size-3.5 text-primary" />
                  Usulan agen AI
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-awas px-2 py-0.5 text-[10px] font-semibold text-awas-teks">
                  <ShieldCheck className="size-3" />2 menunggu persetujuan
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {USULAN.map((u) => (
                  <div key={u.judul} className="flex flex-col gap-1 rounded-lg border bg-card p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[11px] leading-4 font-semibold">{u.judul}</span>
                      <span className={cn("rounded-full px-1.5 py-px text-[9px] font-semibold", u.nada)}>{u.aksi}</span>
                    </div>
                    <span className="text-[10px] leading-4 text-muted-foreground">{u.alasan}</span>
                  </div>
                ))}
              </div>
              <div className="mt-auto flex items-center gap-1.5">
                <span className="rounded-md bg-primary px-2 py-1 text-[10px] leading-4 font-semibold text-primary-foreground">Setujui & jalankan</span>
                <span className="rounded-md border bg-card px-2 py-1 text-[10px] leading-4 font-semibold">Tolak</span>
                <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  Diaudit otomatis
                  <ArrowRight className="size-3" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const BATANG = [
  { kiri: 4, tinggi: 520, terang: 0.04 },
  { kiri: 19, tinggi: 680, terang: 0.055 },
  { kiri: 36, tinggi: 600, terang: 0.04 },
  { kiri: 54, tinggi: 740, terang: 0.05 },
  { kiri: 72, tinggi: 640, terang: 0.04 },
  { kiri: 88, tinggi: 820, terang: 0.055 },
];

export function Hero() {
  return (
    <section className="relative">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 bottom-[220px] overflow-hidden bg-band">
        {BATANG.map((b) => (
          <div
            key={b.kiri}
            className="absolute -bottom-40 w-[9%] rounded-t-lg"
            style={{ left: `${b.kiri}%`, height: b.tinggi, background: `rgba(255,255,255,${b.terang})` }}
          />
        ))}
      </div>
      <div className={cn(WADAH, "relative flex flex-col gap-10 pt-14 web:pt-18")}>
        <div className="mx-auto flex max-w-[820px] flex-col items-center gap-5 text-center text-band-foreground [--ring:#ffffff]">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[13px] font-medium leading-5">
            <Sparkles aria-hidden="true" className="size-3.5" />
            Meta Ads · Google Ads · TikTok Ads · Agen AI dengan persetujuan manusia
          </span>
          <JudulUtama>Iklan di tiga platform. Satu dashboard, satu agen AI.</JudulUtama>
          <p className="max-w-[660px] text-lg leading-7 text-band-redup">
            Cuapi menyatukan metrik Meta Ads, Google Ads, dan TikTok Ads, menunjukkan kampanye yang membakar anggaran, lalu membiarkan agen
            AI mengusulkan tindakan. Tidak ada yang berubah sebelum Anda menyetujuinya.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 self-stretch *:flex-auto web:*:flex-none">
            <Button asChild size="lg" className="border-white bg-white text-[#0b3b2e] hover:bg-white/90">
              <Link href="/daftar">
                Daftar gratis
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" className="border-band-redup bg-transparent text-white hover:bg-white/12">
              <a href="#fitur">Lihat fitur</a>
            </Button>
          </div>
          <p className="text-[13px] leading-5 text-band-redup">
            Ingin mencoba tanpa mendaftar?{" "}
            <Link href="/masuk" className="font-semibold text-white underline underline-offset-4 hover:text-band-redup">
              Masuk dengan akun demo
            </Link>{" "}
            · <code className="font-mono text-[12px] text-white">admin@cuapi.id</code> /{" "}
            <code className="font-mono text-[12px] text-white">DemoCuapi2026!</code>
          </p>
        </div>
        <div className="pb-12 web:pb-16">
          <PratinjauDashboard />
        </div>
      </div>
    </section>
  );
}
