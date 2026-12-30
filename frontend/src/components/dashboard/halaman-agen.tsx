"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronDown,
  FileText,
  History,
  ListChecks,
  Plus,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/klien";
import { useUsulan } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { waktu, waktuRelatif } from "@/lib/format";
import type { PesanAgen, ThreadAgen, ThreadDetailResponse, TraceStep, UsulanAgen } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { useTinggiLayar } from "./layar-keyboard";
import { TanpaIzin } from "./tanpa-izin";
import { KartuUsulanAgen } from "./usulan-agen";

type TabPanel = "usulan" | "alat" | "riwayat";

const SARAN = [
  "Ringkas performa 30 hari terakhir",
  "Kampanye mana yang rugi dan sebaiknya dijeda?",
  "Usulkan penyesuaian anggaran untuk kampanye terbaik",
  "Platform mana yang paling efisien?",
];

const LABEL_KATEGORI: Record<string, string> = { baca: "Baca data", tulis_aman: "Tulis aman", usulan: "Perlu persetujuan" };

function pesanPengguna(teks: string): PesanAgen {
  return { id: -Date.now(), role: "user", content: teks, trace: [], createdAt: new Date().toISOString() };
}

function inline(teks: string, kunci: string): ReactNode[] {
  const bagian: ReactNode[] = [];
  const pola = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;
  let terakhir = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = pola.exec(teks))) {
    if (m.index > terakhir) bagian.push(teks.slice(terakhir, m.index));
    const t = m[0];
    if (t.startsWith("**")) {
      bagian.push(
        <strong key={`${kunci}-b${i++}`} className="font-semibold">
          {t.slice(2, -2)}
        </strong>,
      );
    } else {
      bagian.push(
        <code key={`${kunci}-c${i++}`} className="rounded bg-muted px-1 py-0.5 font-mono text-[13px]">
          {t.slice(1, -1)}
        </code>,
      );
    }
    terakhir = m.index + t.length;
  }
  if (terakhir < teks.length) bagian.push(teks.slice(terakhir));
  return bagian;
}

/** Perender Markdown ringan untuk jawaban agen: judul, paragraf, daftar, garis, tebal, dan kode inline. */
function IsiMarkdown({ teks }: { teks: string }) {
  const baris = teks.replace(/\r\n/g, "\n").split("\n");
  const blok: ReactNode[] = [];
  let daftar: string[] = [];
  let kunci = 0;

  const tutupDaftar = () => {
    if (!daftar.length) return;
    const isi = daftar;
    const id = kunci++;
    blok.push(
      <ul key={`ul-${id}`} className="my-1.5 flex list-disc flex-col gap-1 pl-5 first:mt-0 last:mb-0">
        {isi.map((b, i) => (
          <li key={i} className="pl-0.5">
            {inline(b, `li-${id}-${i}`)}
          </li>
        ))}
      </ul>,
    );
    daftar = [];
  };

  for (const b of baris) {
    const judul = b.match(/^\s{0,3}#{1,6}\s+(.*)$/);
    if (judul) {
      tutupDaftar();
      const id = kunci++;
      blok.push(
        <p key={`h-${id}`} className="mt-3 mb-1 text-[15px] leading-[22px] font-semibold first:mt-0">
          {inline(judul[1], `h-${id}`)}
        </p>,
      );
      continue;
    }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(b)) {
      tutupDaftar();
      blok.push(<hr key={`hr-${kunci++}`} className="my-2.5 border-border" />);
      continue;
    }
    const butir = b.match(/^\s*[-*•]\s+(.*)$/) ?? b.match(/^\s*\d+[.)]\s+(.*)$/);
    if (butir) {
      daftar.push(butir[1]);
      continue;
    }
    if (!b.trim()) {
      tutupDaftar();
      continue;
    }
    tutupDaftar();
    const id = kunci++;
    blok.push(
      <p key={`p-${id}`} className="my-1 first:mt-0 last:mb-0">
        {inline(b, `p-${id}`)}
      </p>,
    );
  }
  tutupDaftar();
  return <div className="flex flex-col">{blok}</div>;
}

function JejakLangkah({ langkah }: { langkah: TraceStep[] }) {
  const [buka, setBuka] = useState(false);
  if (!langkah.length) return null;
  return (
    <div className="flex flex-col items-start">
      <button
        type="button"
        onClick={() => setBuka((v) => !v)}
        aria-expanded={buka}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1.5 text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <ListChecks aria-hidden="true" className="size-4" />
        {buka ? "Sembunyikan langkah agen" : `Lihat langkah agen (${langkah.length})`}
        <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform", buka && "rotate-180")} />
      </button>
      {buka && (
        <ol className="mt-1 flex w-full flex-col gap-2 rounded-xl border bg-muted/40 p-3 text-[13px] leading-5">
          {langkah.map((l, i) => {
            const Ikon =
              l.type === "plan"
                ? ListChecks
                : l.type === "tool"
                  ? Wrench
                  : l.type === "proposal"
                    ? FileText
                    : l.type === "llm"
                      ? Sparkles
                      : CheckCircle2;
            const warna =
              l.status === "error" ? "text-destructive" : l.status === "pending" ? "text-awas-teks" : "text-primary";
            return (
              <li key={`${l.type}-${i}`} className="flex gap-2.5">
                <span
                  className={cn("mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-card", warna)}
                >
                  <Ikon aria-hidden="true" className="size-3.5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="break-words">
                    <span className="font-semibold">{l.title}</span>
                    {l.tool && (
                      <code className="ml-1.5 rounded bg-card px-1.5 py-0.5 font-mono text-[12px] text-muted-foreground">
                        {l.tool}
                      </code>
                    )}
                    {l.status === "error" && <span className="ml-1.5 font-semibold text-destructive">gagal</span>}
                  </p>
                  {l.detail && <p className="break-words text-muted-foreground">{l.detail}</p>}
                  {l.args !== undefined && l.args !== null && (
                    <pre className="mt-0.5 max-h-28 overflow-auto rounded-md bg-card px-2 py-1.5 font-mono text-[12px] break-words whitespace-pre-wrap text-muted-foreground">
                      {typeof l.args === "string" ? l.args : JSON.stringify(l.args)}
                    </pre>
                  )}
                  {l.result && (
                    <pre className="mt-0.5 max-h-36 overflow-auto rounded-md bg-card px-2 py-1.5 font-mono text-[12px] break-words whitespace-pre-wrap text-muted-foreground">
                      {l.result}
                    </pre>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function GelembungPesan({ pesan, nama }: { pesan: PesanAgen; nama: string }) {
  if (pesan.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-[23px] whitespace-pre-wrap text-primary-foreground">
          {pesan.content}
        </div>
        <span className="pr-1 text-[12px] text-muted-foreground">{waktu(pesan.createdAt)}</span>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground sm:inline-flex"
      >
        <Sparkles className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="max-w-[96%] rounded-2xl rounded-tl-md border bg-card px-4 py-3 text-[15px] leading-[23px]">
          <IsiMarkdown teks={pesan.content} />
        </div>
        <div className="flex flex-wrap items-center gap-x-2">
          <JejakLangkah langkah={pesan.trace ?? []} />
          <span className="text-[12px] text-muted-foreground" title={waktu(pesan.createdAt)}>
            {waktu(pesan.createdAt)}
          </span>
        </div>
        <span className="sr-only">Jawaban agen untuk {nama}</span>
      </div>
    </div>
  );
}

/* --------------------------- Panel samping --------------------------- */

function IsiPanel({ tab, onTab }: { tab: TabPanel; onTab: (tab: TabPanel) => void }) {
  const { user } = useAuth();
  const kueriUsulan = useUsulan();
  const kueriAlat = useQuery({ queryKey: ["agent-tools", user?.id], queryFn: api.agen.tools });
  const kueriAudit = useQuery({ queryKey: ["agent-audit"], queryFn: api.agen.audit, enabled: tab === "riwayat" });

  const jumlah = kueriUsulan.data?.counts;
  const daftarUsulan: UsulanAgen[] = kueriUsulan.data?.proposals ?? [];
  const menunggu = daftarUsulan.filter((u) => u.status === "pending");
  const selesai = daftarUsulan.filter((u) => u.status !== "pending");

  const tabItem: { id: TabPanel; label: string; lencana?: number }[] = [
    { id: "usulan", label: "Usulan", lencana: jumlah?.pending },
    { id: "alat", label: "Alat" },
    { id: "riwayat", label: "Riwayat" },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="tablist" aria-label="Panel agen" className="flex gap-1 border-b px-3 pt-3">
        {tabItem.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => onTab(t.id)}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-t-lg border-b-2 px-3 text-sm font-semibold transition-colors",
              tab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {t.label}
            {t.id === "usulan" && Boolean(t.lencana) && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-awas px-1.5 text-[11px] font-bold text-awas-teks">
                {t.lencana}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5" role="tabpanel">
        {tab === "usulan" && (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] leading-5 text-muted-foreground">
              Agen hanya mengusulkan. Tidak ada anggaran atau status kampanye yang berubah sebelum Anda menekan{" "}
              <strong className="font-semibold text-foreground">Setujui</strong>.
            </p>
            {kueriUsulan.isLoading && (
              <div className="flex flex-col gap-2.5">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
            )}
            {kueriUsulan.error && !kueriUsulan.data && (
              <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-3 text-sm">
                <p className="text-muted-foreground">{kueriUsulan.error.message}</p>
                <Button size="sm" variant="outline" className="min-h-9" onClick={() => void kueriUsulan.refetch()}>
                  Coba lagi
                </Button>
              </div>
            )}
            {kueriUsulan.data && daftarUsulan.length === 0 && (
              <div className="rounded-xl border border-dashed bg-card/70 px-4 py-6 text-center">
                <p className="text-sm font-semibold">Belum ada usulan</p>
                <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                  Minta agen menganalisis kampanye, misalnya: &ldquo;Kampanye mana yang rugi dan sebaiknya dijeda?&rdquo;
                </p>
              </div>
            )}
            {menunggu.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h3 className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Menunggu persetujuan ({menunggu.length})
                </h3>
                {menunggu.map((u) => (
                  <KartuUsulanAgen key={u.id} usulan={u} sorot />
                ))}
              </section>
            )}
            {selesai.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h3 className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Sudah diputuskan ({selesai.length})
                </h3>
                {selesai.map((u) => (
                  <KartuUsulanAgen key={u.id} usulan={u} />
                ))}
              </section>
            )}
          </div>
        )}

        {tab === "alat" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-3.5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
                Mesin agen: {kueriAlat.data?.mode === "llm" ? "Gemini" : "Perencana lokal"}
              </p>
              <p className="text-[13px] leading-5 text-muted-foreground">
                {kueriAlat.data?.mode === "llm"
                  ? `Model ${kueriAlat.data.model} memilih alat sesuai permintaan. Perubahan kampanye tetap memerlukan persetujuan.`
                  : "Agen memakai aturan lokal. Tambahkan API key Google AI Studio untuk memakai Gemini."}
              </p>
            </div>
            {kueriAlat.isLoading && (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            )}
            {kueriAlat.data && (
              <ul className="flex flex-col gap-2">
                {kueriAlat.data.tools.map((alat) => (
                  <li key={alat.name} className="flex flex-col gap-1.5 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-start justify-between gap-1.5">
                      <p className="text-sm font-semibold">{alat.label}</p>
                      <Badge variant={alat.category === "baca" ? "netral" : alat.category === "usulan" ? "awas" : "untung"}>
                        {LABEL_KATEGORI[alat.category] ?? alat.category}
                      </Badge>
                    </div>
                    <p className="text-[13px] leading-5 text-muted-foreground">{alat.description}</p>
                    <code className="w-fit rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-muted-foreground">
                      {alat.name}
                    </code>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[13px] leading-5 text-muted-foreground">
              Alat <strong className="font-semibold text-foreground">baca</strong> hanya membaca database. Alat{" "}
              <strong className="font-semibold text-foreground">tulis aman</strong> membuat draf laporan. Alat{" "}
              <strong className="font-semibold text-foreground">usulan</strong> tidak mengubah apa pun sampai disetujui
              manusia.
            </p>
          </div>
        )}

        {tab === "riwayat" && (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] leading-5 text-muted-foreground">
              Catatan aktivitas agen: usulan dibuat, disetujui, ditolak, atau gagal dijalankan.
            </p>
            {kueriAudit.isLoading && (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            )}
            {kueriAudit.error && !kueriAudit.data && (
              <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-3 text-sm">
                <p className="text-muted-foreground">{kueriAudit.error.message}</p>
                <Button size="sm" variant="outline" className="min-h-9" onClick={() => void kueriAudit.refetch()}>
                  Coba lagi
                </Button>
              </div>
            )}
            {kueriAudit.data && kueriAudit.data.logs.length === 0 && (
              <p className="rounded-xl border border-dashed bg-card/70 px-4 py-6 text-center text-sm text-muted-foreground">
                Belum ada aktivitas agen.
              </p>
            )}
            {kueriAudit.data && kueriAudit.data.logs.length > 0 && (
              <ol className="flex flex-col gap-2">
                {kueriAudit.data.logs.map((log) => (
                  <li key={log.id} className="flex flex-col gap-1 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-muted-foreground">
                        {log.action}
                      </code>
                      <span className="text-[12px] text-muted-foreground" title={waktu(log.createdAt)}>
                        {waktuRelatif(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-[13px] leading-5">{log.detail}</p>
                    {log.userName && <p className="text-[12px] text-muted-foreground">oleh {log.userName}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function DaftarThread({
  threads,
  idAktif,
  memuat,
  galat,
  onPilih,
  onBaru,
  onHapus,
  onUlang,
}: {
  threads: ThreadAgen[];
  idAktif: number | null;
  memuat: boolean;
  galat: string | null;
  onPilih: (id: number) => void;
  onBaru: () => void;
  onHapus: (thread: ThreadAgen) => void;
  onUlang: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-3">
        <Button variant="outline" className="w-full justify-start" onClick={onBaru}>
          <Plus aria-hidden="true" />
          Percakapan baru
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {memuat && (
          <div className="flex flex-col gap-2 px-1">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        )}
        {galat && !threads.length && (
          <div className="flex flex-col items-start gap-2 px-2 py-3 text-sm">
            <p className="text-muted-foreground">{galat}</p>
            <Button size="sm" variant="outline" className="min-h-9" onClick={onUlang}>
              Coba lagi
            </Button>
          </div>
        )}
        {!memuat && !galat && threads.length === 0 && (
          <p className="px-2 py-3 text-[13px] leading-5 text-muted-foreground">
            Belum ada percakapan. Mulai dengan pertanyaan di sebelah kanan.
          </p>
        )}
        <ul className="flex flex-col gap-1">
          {threads.map((t) => {
            const aktif = t.id === idAktif;
            return (
              <li key={t.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onPilih(t.id)}
                  aria-current={aktif ? "true" : undefined}
                  className={cn(
                    "flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 pr-10 text-left transition-colors",
                    aktif ? "bg-accent text-accent-foreground" : "hover:bg-muted",
                  )}
                >
                  <span className="truncate text-sm font-semibold">{t.title}</span>
                  <span
                    className={cn("truncate text-[12px]", aktif ? "text-accent-foreground/80" : "text-muted-foreground")}
                  >
                    {t.preview || "Belum ada pesan"}
                  </span>
                  <span className={cn("text-[11px]", aktif ? "text-accent-foreground/75" : "text-muted-foreground/80")}>
                    {waktuRelatif(t.updatedAt)} · {t.messageCount} pesan
                  </span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHapus(t);
                  }}
                  aria-label={`Hapus percakapan ${t.title}`}
                  title="Hapus percakapan"
                  className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-destructive"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------ Halaman ------------------------------ */

export function HalamanAgen() {
  const cari = useSearchParams();
  const { boleh, user } = useAuth();
  const klien = useQueryClient();
  const bolehAgen = boleh("agent:use");

  const tabParam = cari.get("tab");
  const tabAwal: TabPanel = tabParam === "alat" || tabParam === "riwayat" ? tabParam : "usulan";

  const [idAktif, setIdAktif] = useState<number | null>(null);
  const [tab, setTab] = useState<TabPanel>(tabAwal);
  const [sheetThread, setSheetThread] = useState(false);
  const [sheetPanel, setSheetPanel] = useState(tabParam === "usulan" || tabParam === "riwayat" || tabParam === "alat");
  const [teks, setTeks] = useState("");
  const [threadDihapus, setThreadDihapus] = useState<ThreadAgen | null>(null);

  const akar = useRef<HTMLDivElement>(null);
  const areaPesan = useRef<HTMLDivElement>(null);
  const inputPesan = useRef<HTMLTextAreaElement>(null);

  const gulirKeBawah = useCallback(() => {
    const el = areaPesan.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  useTinggiLayar(akar, gulirKeBawah);

  const kueriThreads = useQuery({ queryKey: ["agent-threads"], queryFn: api.agen.threads, enabled: bolehAgen });
  const kueriThread = useQuery({
    queryKey: ["agent-thread", idAktif],
    queryFn: () => api.agen.thread(Number(idAktif)),
    enabled: bolehAgen && idAktif !== null,
  });
  const kueriAlat = useQuery({ queryKey: ["agent-tools", user?.id], queryFn: api.agen.tools, enabled: bolehAgen });
  const kueriUsulan = useUsulan();

  const kirimPesan = useMutation({
    mutationFn: (pesan: string) => api.agen.chat({ threadId: idAktif ?? undefined, message: pesan }),
    onSuccess: (res, pesan) => {
      const sekarang = new Date().toISOString();
      klien.setQueryData<ThreadDetailResponse>(["agent-thread", res.threadId], (lama) => {
        if (lama) {
          const sudahAda = lama.messages.some((m) => m.id === res.message.id);
          const adaOptimis = lama.messages.some((m) => m.id < 0 && m.content === pesan);
          const pesanBaru = sudahAda
            ? lama.messages
            : [...(adaOptimis ? lama.messages : [...lama.messages, pesanPengguna(pesan)]), res.message];
          return {
            ...lama,
            messages: pesanBaru,
            proposals: res.proposals ?? lama.proposals,
            thread: { ...lama.thread, updatedAt: sekarang },
          };
        }
        return {
          thread: {
            id: res.threadId,
            title: pesan.length > 64 ? `${pesan.slice(0, 64)}…` : pesan,
            createdAt: sekarang,
            updatedAt: sekarang,
          },
          messages: [pesanPengguna(pesan), res.message],
          proposals: res.proposals ?? [],
        };
      });
      setIdAktif(res.threadId);
      setTeks("");
      void klien.invalidateQueries({ queryKey: ["agent-thread", res.threadId] });
      void klien.invalidateQueries({ queryKey: ["agent-threads"] });
      void klien.invalidateQueries({ queryKey: ["proposals"] });
      void klien.invalidateQueries({ queryKey: ["agent-audit"] });
      void klien.invalidateQueries({ queryKey: ["ringkasan"] });
    },
    onError: (err, pesan) => {
      toast.error(err.message);
      setTeks((kini) => (kini.trim() ? kini : pesan));
    },
  });

  const hapusThread = useMutation({
    mutationFn: (id: number) => api.agen.deleteThread(id),
    onSuccess: (_res, id) => {
      toast.success("Percakapan dihapus.");
      setThreadDihapus(null);
      if (idAktif === id) setIdAktif(null);
      klien.removeQueries({ queryKey: ["agent-thread", id] });
      void klien.invalidateQueries({ queryKey: ["agent-threads"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const pesanTampil = idAktif ? (kueriThread.data?.messages ?? []) : [];
  const jumlahTampil = pesanTampil.length;
  const sedangMengirim = kirimPesan.isPending;

  useEffect(() => {
    gulirKeBawah();
  }, [jumlahTampil, idAktif, sedangMengirim, gulirKeBawah]);

  if (!bolehAgen) {
    return (
      <div className="p-4 lebar:px-9 lebar:pt-7 lebar:pb-10">
        <h1 className="mb-4 text-[26px] leading-9 font-semibold tracking-[-0.01em]">Agen AI</h1>
        <TanpaIzin izin="agent:use" />
      </div>
    );
  }

  const threads = kueriThreads.data?.threads ?? [];
  const threadAktif = threads.find((t) => t.id === idAktif);
  const judulAktif = idAktif ? (kueriThread.data?.thread.title ?? threadAktif?.title ?? "Percakapan") : "Percakapan baru";
  const usulanThread: UsulanAgen[] = kueriThread.data?.proposals ?? [];
  const jumlahPending = kueriUsulan.data?.counts.pending ?? 0;
  const modeAlat = kueriAlat.data?.mode;
  const nama = user?.name.split(" ")[0] ?? "Anda";

  const kirim = (teksKirim?: string) => {
    const isi = (teksKirim ?? teks).trim();
    if (!isi || kirimPesan.isPending) return;
    setTeks("");
    kirimPesan.mutate(isi);
    requestAnimationFrame(() => inputPesan.current?.focus());
  };

  const kirimForm = (e: FormEvent) => {
    e.preventDefault();
    kirim();
  };

  const pilihThread = (id: number) => {
    setIdAktif(id);
    setSheetThread(false);
  };

  const mulaiBaru = () => {
    setIdAktif(null);
    setSheetThread(false);
    setTeks("");
    requestAnimationFrame(() => inputPesan.current?.focus());
  };

  const bukaPanel = (tabTujuan: TabPanel) => {
    setTab(tabTujuan);
    setSheetPanel(true);
  };

  const kontenDaftarThread = (
    <DaftarThread
      threads={threads}
      idAktif={idAktif}
      memuat={kueriThreads.isLoading}
      galat={kueriThreads.error?.message ?? null}
      onPilih={pilihThread}
      onBaru={mulaiBaru}
      onHapus={(t) => setThreadDihapus(t)}
      onUlang={() => void kueriThreads.refetch()}
    />
  );

  return (
    <div
      ref={akar}
      className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background lebar:flex-row"
      style={{
        height: "calc(var(--tinggi-layar, 100dvh) - var(--tinggi-navbar))",
        transform: "translateY(var(--geser-layar, 0px))",
      }}
    >
      {/* Kolom percakapan (desktop) */}
      <aside aria-label="Daftar percakapan" className="hidden w-[260px] shrink-0 flex-col border-r bg-card/60 lebar:flex">
        <div className="border-b px-4 py-4">
          <h1 className="text-[17px] leading-6 font-semibold">Agen AI</h1>
          <p className="text-[13px] leading-5 text-muted-foreground">Analisis, usulan aksi, dan laporan.</p>
        </div>
        {kontenDaftarThread}
      </aside>

      {/* Kolom utama: percakapan */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Percakapan dengan agen">
        <div className="flex items-center justify-between gap-3 border-b bg-card/70 px-4 py-2.5 lebar:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lebar:hidden"
            onClick={() => setSheetThread(true)}
            aria-label="Daftar percakapan"
          >
            <History />
          </Button>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="truncate text-sm font-semibold">{judulAktif}</h2>
            <p className="truncate text-[12px] leading-4 text-muted-foreground">
              {modeAlat === "llm"
                ? kueriAlat.data?.model
                : modeAlat === "local"
                  ? "Mode lokal"
                  : "Agen Cuapi"}
            </p>
          </div>
          <Button asChild variant="ghost" size="icon">
            <Link href="/dashboard/profil/agen" aria-label="Pengaturan Agen AI" title="Pengaturan Agen AI"><Settings2 /></Link>
          </Button>
          <Button type="button" variant="outline" size="sm" className="min-h-9" onClick={() => bukaPanel(tab)}>
            <FileText aria-hidden="true" />
            Panel agen
            {jumlahPending > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-awas px-1.5 text-[11px] font-bold text-awas-teks">
                {jumlahPending}
              </span>
            )}
          </Button>
        </div>

        <div
          ref={areaPesan}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 lebar:px-6"
          aria-live="polite"
        >
          <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5">
            {idAktif === null && pesanTampil.length === 0 && !sedangMengirim && (
              <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-4 text-center">
                <span
                  aria-hidden="true"
                  className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground"
                >
                  <Sparkles className="size-6" />
                </span>
                <div className="flex max-w-[520px] flex-col gap-1.5">
                  <h2 className="text-xl leading-7 font-semibold">Halo {nama}, mau analisis apa hari ini?</h2>
                  <p className="text-sm leading-5 text-muted-foreground">
                    Tanyakan performa iklan Anda. Agen akan memanggil alat yang sesuai, menunjukkan langkahnya, dan membuat
                    usulan aksi yang menunggu persetujuan Anda.
                  </p>
                  {modeAlat === "local" && <Link className="text-sm font-medium text-primary hover:underline" href="/dashboard/profil/agen">Hubungkan Google AI Studio</Link>}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {SARAN.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => kirim(s)}
                      disabled={sedangMengirim}
                      className="min-h-10 rounded-full border bg-background px-3.5 py-1.5 text-left text-[13px] font-medium transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground disabled:opacity-60"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {kueriThread.isLoading && idAktif !== null && (
              <div className="flex flex-col gap-3">
                <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
                <Skeleton className="h-28 w-5/6 rounded-2xl" />
              </div>
            )}
            {kueriThread.error && idAktif !== null && (
              <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-sm">
                <p className="text-muted-foreground">{kueriThread.error.message}</p>
                <Button size="sm" variant="outline" className="min-h-9" onClick={() => void kueriThread.refetch()}>
                  Coba lagi
                </Button>
              </div>
            )}

            {pesanTampil.map((p) => (
              <GelembungPesan key={p.id} pesan={p} nama={nama} />
            ))}

            {sedangMengirim && kirimPesan.variables && (
              <Fragment>
                <GelembungPesan pesan={pesanPengguna(kirimPesan.variables)} nama={nama} />
                <div className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground sm:inline-flex"
                  >
                    <Sparkles className="size-4" />
                  </span>
                  <div
                    className="inline-flex items-center gap-2 rounded-2xl rounded-tl-md border bg-card px-4 py-3 text-sm text-muted-foreground"
                    role="status"
                  >
                    <span aria-hidden="true" className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="size-1.5 animate-pulse rounded-full bg-primary"
                          style={{ animationDelay: `${i * 150}ms` }}
                        />
                      ))}
                    </span>
                    Agen menganalisis data dan memilih alat…
                  </div>
                </div>
              </Fragment>
            )}

            {idAktif !== null && !kueriThread.isLoading && usulanThread.length > 0 && (
              <section
                aria-label="Usulan dari percakapan ini"
                className="flex flex-col gap-2.5 rounded-2xl border border-dashed bg-muted/30 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Usulan dari percakapan ini
                  </h3>
                  <Button
                    onClick={() => bukaPanel("usulan")}
                    variant="link"
                    size="sm"
                    className="h-auto min-h-0 px-0 py-0 text-[13px]"
                  >
                    Buka panel usulan
                  </Button>
                </div>
                {usulanThread.map((u) => (
                  <KartuUsulanAgen key={u.id} usulan={u} sorot />
                ))}
              </section>
            )}
          </div>
        </div>

        <form
          onSubmit={kirimForm}
          className="border-t bg-card px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lebar:px-6"
        >
          <div className="mx-auto flex w-full max-w-[820px] flex-col gap-2">
            <div className="flex items-end gap-2 rounded-2xl border bg-background p-1.5 pl-3 transition-colors focus-within:border-primary">
              <Textarea
                ref={inputPesan}
                aria-label="Tulis pesan untuk agen"
                placeholder={
                  idAktif
                    ? "Tanya lanjutan tentang performa iklan…"
                    : "Contoh: Kampanye mana yang rugi dan sebaiknya dijeda?"
                }
                value={teks}
                onChange={(e) => setTeks(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    kirim();
                  }
                }}
                rows={1}
                maxLength={2000}
                className="field-sizing-content max-h-40 min-h-10 flex-1 resize-none border-0 bg-transparent px-0 py-2 text-[15px] leading-[22px] shadow-none focus-visible:outline-none"
                disabled={sedangMengirim}
              />
              <Button
                type="submit"
                size="icon"
                className="size-10 shrink-0 rounded-xl"
                disabled={!teks.trim() || sedangMengirim}
                aria-label="Kirim pesan"
                title="Kirim (Enter)"
              >
                <Send aria-hidden="true" />
              </Button>
            </div>
            <p className="text-center text-[12px] leading-4 text-muted-foreground">
              Enter untuk kirim, Shift+Enter untuk baris baru. Agen hanya membuat usulan — perubahan terjadi setelah Anda
              menyetujui.
            </p>
          </div>
        </form>
      </section>

      <Sheet open={sheetThread} onOpenChange={setSheetThread}>
        <SheetContent side="left" className="w-[86vw] gap-0 p-0 sm:max-w-[340px]">
          <SheetHeader className="border-b px-4 py-3.5">
            <SheetTitle>Percakapan</SheetTitle>
            <SheetDescription>Pilih percakapan lama atau mulai yang baru.</SheetDescription>
          </SheetHeader>
          {kontenDaftarThread}
        </SheetContent>
      </Sheet>

      <Sheet open={sheetPanel} onOpenChange={setSheetPanel}>
        <SheetContent side="right" className="w-[92vw] gap-0 p-0 sm:max-w-[420px]">
          <SheetHeader className="border-b px-4 py-3.5">
            <SheetTitle>Panel agen</SheetTitle>
            <SheetDescription>Usulan yang menunggu persetujuan, daftar alat, dan riwayat aktivitas.</SheetDescription>
          </SheetHeader>
          <IsiPanel tab={tab} onTab={setTab} />
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(threadDihapus)}
        onOpenChange={(buka) => !buka && !hapusThread.isPending && setThreadDihapus(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus percakapan?</DialogTitle>
            <DialogDescription>
              Percakapan <strong className="font-semibold text-foreground">{threadDihapus?.title}</strong> beserta pesannya
              akan dihapus permanen. Usulan yang sudah dibuat tetap tersimpan di panel usulan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button variant="outline" onClick={() => setThreadDihapus(null)} disabled={hapusThread.isPending}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => threadDihapus && hapusThread.mutate(threadDihapus.id)}
              disabled={hapusThread.isPending}
            >
              {hapusThread.isPending ? "Menghapus…" : "Ya, hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
