"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CreditCard, ExternalLink, ReceiptText, Sparkles } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api/klien";
import { useLangganan, usePaket } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { angka, rupiah, waktu } from "@/lib/format";
import { PAKET_BAWAAN } from "@/lib/paket";
import type { BillingCycle, CheckoutResponse, Invoice, Paket, PlanId } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { Halaman } from "./halaman";
import { GagalMuat, JudulKartu, Kartu, Kosong, Memuat } from "./kartu";
import { BadgeStatusInvoice } from "./platform";
import { TanpaIzin } from "./tanpa-izin";

const labelStatusLangganan: Record<string, string> = {
  active: "Aktif",
  trialing: "Uji coba",
  past_due: "Menunggu pembayaran",
  canceled: "Dibatalkan",
  expired: "Kedaluwarsa",
  free: "Gratis",
};

import { NavigasiBagian } from "./navigasi-bagian";
export function HalamanLangganan({ bagian = "aktif" }: { bagian?: "aktif" | "paket" | "tagihan" }) {
  const cari = useSearchParams();
  const { boleh, segarkan } = useAuth();
  const klien = useQueryClient();
  const bolehKelola = boleh("billing:manage");
  const kueri = useLangganan();
  const kueriPaket = usePaket();

  const [siklus, setSiklus] = useState<BillingCycle>(() => (cari.get("siklus") === "tahunan" ? "yearly" : "monthly"));
  const paketDisorot = cari.get("paket");
  const [hasilCheckout, setHasilCheckout] = useState<CheckoutResponse | null>(null);
  const [dialogBatal, setDialogBatal] = useState(false);

  const paket: Paket[] = kueriPaket.data?.plans?.length ? kueriPaket.data.plans : PAKET_BAWAAN;
  const demoPayments = kueri.data?.demoPayments ?? kueriPaket.data?.demoPayments ?? true;

  const segarkanLangganan = () => {
    void klien.invalidateQueries({ queryKey: ["langganan"] });
    void klien.invalidateQueries({ queryKey: ["paket"] });
    void segarkan();
  };

  const checkout = useMutation({
    mutationFn: (v: { plan: "professional" | "enterprise"; cycle: BillingCycle }) => api.langganan.checkout(v),
    onSuccess: (res) => {
      setHasilCheckout(res);
      void klien.invalidateQueries({ queryKey: ["langganan"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const simulasi = useMutation({
    mutationFn: (externalId: string) => api.langganan.simulate(externalId),
    onSuccess: (data) => {
      klien.setQueryData(["langganan"], data);
      toast.success("Pembayaran simulasi berhasil. Paket langganan diperbarui.");
      setHasilCheckout(null);
      segarkanLangganan();
    },
    onError: (err) => toast.error(err.message),
  });

  const cek = useMutation({
    mutationFn: api.langganan.cek,
    onSuccess: (hasil, id) => {
      klien.setQueryData(["langganan"], hasil);
      const status = hasil.invoices.find((inv) => inv.externalId === id)?.status;
      if (status === "paid") {
        setHasilCheckout(null);
        segarkanLangganan();
        toast.success("Pembayaran terkonfirmasi. Paket aktif.");
      } else if (status === "pending") {
        toast.info("Pembayaran belum terkonfirmasi. Coba lagi beberapa saat lagi.");
      } else {
        setHasilCheckout(null);
        toast.error("Invoice tidak berlaku. Silakan buat tagihan baru.");
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const batalkan = useMutation({
    mutationFn: () => api.langganan.cancel(),
    onSuccess: (data) => {
      klien.setQueryData(["langganan"], data);
      toast.success("Langganan dibatalkan. Perusahaan kembali ke paket Gratis.");
      setDialogBatal(false);
      segarkanLangganan();
    },
    onError: (err) => toast.error(err.message),
  });

  if (!bolehKelola) {
    return (
      <Halaman judul="Langganan & Tagihan" keterangan="Kelola paket langganan, lihat pemakaian, dan unduh riwayat invoice.">
        <TanpaIzin izin="billing:manage" />
      </Halaman>
    );
  }

  const data = kueri.data;
  const kembali = data?.invoices.find((inv) => inv.externalId === cari.get("invoice") && inv.xenditInvoiceId);
  const tombolCek = (inv: Invoice) => (
    <Button size="sm" disabled={cek.isPending} onClick={() => cek.mutate(inv.externalId)}>
      {cek.isPending && cek.variables === inv.externalId ? "Memeriksa…" : "Cek status pembayaran"}
    </Button>
  );
  const rencanaAktif: PlanId | undefined = data?.tenant.plan;
  const sibukCheckout = checkout.isPending;

  const kolomInvoice: Kolom<Invoice>[] = [
    {
      judul: "Invoice",
      nilai: (inv) => inv.plan,
      isi: (inv) => (
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">{paket.find((p) => p.id === inv.plan)?.name ?? inv.plan}</span>
          <span className="truncate font-mono text-[12px] leading-5 font-normal text-muted-foreground">
            {inv.externalId}
          </span>
        </span>
      ),
    },
    {
      judul: "Siklus",
      lebarMinimum: 880,
      nilai: (inv) => inv.billingCycle,
      isi: (inv) => (inv.billingCycle === "yearly" ? "Tahunan" : "Bulanan"),
    },
    {
      judul: "Jumlah",
      nilai: (inv) => inv.amount,
      isi: (inv) => <span className="font-semibold whitespace-nowrap">{rupiah(inv.amount)}</span>,
      kanan: true,
    },
    { judul: "Status", nilai: (inv) => inv.status, isi: (inv) => <BadgeStatusInvoice status={inv.status} /> },
    {
      judul: "Tanggal",
      lebarMinimum: 770,
      nilai: (inv) => inv.createdAt,
      isi: (inv) => (
        <span className="flex flex-col whitespace-nowrap">
          <span>{waktu(inv.createdAt, false)}</span>
          {inv.paidAt && (
            <span className="text-[13px] leading-5 text-muted-foreground">Lunas {waktu(inv.paidAt, false)}</span>
          )}
        </span>
      ),
    },
    {
      judul: "Aksi",
      isi: (inv) => (
        <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
          {inv.status === "pending" && inv.xenditInvoiceId && tombolCek(inv)}
          {inv.status === "pending" && !inv.xenditInvoiceId && demoPayments && (
            <Button
              size="sm"
              className="min-h-8"
              disabled={simulasi.isPending}
              onClick={() => simulasi.mutate(inv.externalId)}
            >
              {simulasi.isPending && simulasi.variables === inv.externalId ? "Memproses…" : "Tandai lunas"}
            </Button>
          )}
          {inv.invoiceUrl && inv.status === "pending" && (
            <Button asChild variant="outline" size="sm" className="min-h-8">
              <a href={inv.invoiceUrl} target="_blank" rel="noopener noreferrer">
                Buka
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
          )}
          {inv.status !== "pending" && inv.invoiceUrl && (
            <span className="text-[12px] text-muted-foreground">{inv.paymentMethod ? `via ${inv.paymentMethod}` : "—"}</span>
          )}
        </span>
      ),
      kanan: true,
    },
  ];

  return (
    <Halaman
      judul={bagian === "tagihan" ? "Tagihan" : bagian === "paket" ? "Pilih paket" : "Langganan"}
      keterangan={
        bagian === "tagihan"
          ? "Lihat invoice dan selesaikan pembayaran."
          : bagian === "paket"
            ? "Pilih paket dan siklus pembayaran."
            : "Paket aktif dan pemakaian perusahaan."
      }
      aksi={
        <>
          {data && (
            <Badge variant={data.xenditConfigured ? "untung" : "awas"}>
              <CreditCard aria-hidden="true" />
              {demoPayments ? "Pembayaran simulasi" : data.xenditConfigured ? "Xendit aktif" : "Xendit belum dikonfigurasi"}
            </Badge>
          )}
        </>
      }
    >
      <NavigasiBagian grup="langganan" />
      {kembali && (
        <Kartu role="status">
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 break-all">Invoice {kembali.externalId}</p>
            <BadgeStatusInvoice status={kembali.status} />
            {kembali.status === "pending" && tombolCek(kembali)}
          </div>
        </Kartu>
      )}
      {kueri.isLoading && <Memuat kartu={1} />}
      {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {data && (
        <>
          {bagian === "aktif" && (
            <div className="grid gap-4 lebar:grid-cols-2 lebar:gap-5">
              <Kartu className="gap-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <JudulKartu judul="Paket saat ini" keterangan="Langganan berlaku untuk seluruh workspace perusahaan." />
                  <Badge variant={data.tenant.subscriptionStatus === "active" ? "untung" : "netral"}>
                    {labelStatusLangganan[data.tenant.subscriptionStatus] ?? data.tenant.subscriptionStatus}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className="text-xl font-semibold tracking-tight">{data.tenant.planName}</p>
                  <p className="text-sm text-muted-foreground">
                    {data.tenant.plan === "free"
                      ? "Gratis selamanya"
                      : data.tenant.subscriptionEndsAt
                        ? `Berlaku sampai ${waktu(data.tenant.subscriptionEndsAt, false)}`
                        : "Aktif"}
                    {data.tenant.billingCycle
                      ? ` · siklus ${data.tenant.billingCycle === "yearly" ? "tahunan" : "bulanan"}`
                      : ""}
                  </p>
                </div>
                <p className="text-sm leading-5 text-muted-foreground">{data.currentPlan.tagline}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  {data.tenant.plan !== "free" && (
                    <Button variant="outline" size="sm" className="min-h-9" onClick={() => setDialogBatal(true)}>
                      Batalkan langganan
                    </Button>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {data.enforcementEnabled ? "Batas paket berlaku." : "Batas paket belum diberlakukan."}
                  </span>
                </div>
              </Kartu>

              <Kartu className="gap-3">
                <JudulKartu judul="Pemakaian workspace" keterangan="Dibandingkan dengan batas paket saat ini." />
                <div className="flex flex-col gap-3.5">
                  {[
                    { label: "Akun iklan", used: data.usage.accounts.used, limit: data.usage.accounts.limit },
                    { label: "Anggota tim", used: data.usage.staff.used, limit: data.usage.staff.limit },
                  ].map((u) => {
                    const persenPakai = u.limit > 0 ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 100;
                    const lewat = u.limit > 0 && u.used > u.limit;
                    return (
                      <div key={u.label} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-medium">{u.label}</span>
                          <span className={cn("font-semibold", lewat && "text-destructive")}>
                            {angka(u.used)} / {angka(u.limit)}
                          </span>
                        </div>
                        <span
                          role="progressbar"
                          aria-label={`Pemakaian ${u.label}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={persenPakai}
                          className="h-2 w-full overflow-hidden rounded-full bg-muted"
                        >
                          <span
                            className={cn("block h-full rounded-full", lewat ? "bg-destructive" : "bg-primary")}
                            style={{ width: `${Math.max(3, persenPakai)}%` }}
                          />
                        </span>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between gap-2 border-t pt-3 text-sm">
                    <span className="font-medium">Kampanye tersimpan</span>
                    <span className="font-semibold">{angka(data.usage.campaigns.used)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">Pesan agen AI</span>
                    <span className="text-muted-foreground">
                      Batas {angka(data.currentPlan.limits.aiMessages)} pesan / bulan
                    </span>
                  </div>
                </div>
              </Kartu>
            </div>
          )}
          {bagian === "paket" && (
            <section className="flex flex-col gap-4" aria-label="Pilihan paket">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <JudulKartu
                  judul="Pilih paket"
                  keterangan="Harga dalam Rupiah. Pembayaran tahunan lebih hemat dua bulan dibanding bulanan."
                />
                <div
                  role="group"
                  aria-label="Siklus pembayaran"
                  className="inline-flex gap-1 rounded-[10px] border bg-card p-1"
                >
                  {(
                    [
                      { nilai: "monthly", label: "Bulanan" },
                      { nilai: "yearly", label: "Tahunan" },
                    ] as const
                  ).map((o) => (
                    <button
                      key={o.nilai}
                      type="button"
                      aria-pressed={siklus === o.nilai}
                      onClick={() => setSiklus(o.nilai)}
                      className={cn(
                        "min-h-9 rounded-[7px] px-4 text-sm font-semibold transition-colors",
                        siklus === o.nilai
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {o.label}
                      {o.nilai === "yearly" && (
                        <span className="ml-1.5 hidden text-[11px] font-bold opacity-80 sm:inline">HEMAT 2 BLN</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {paket.map((p) => {
                  const harga = siklus === "yearly" ? p.priceYearly : p.priceMonthly;
                  const sekarang = rencanaAktif === p.id;
                  const disorot = paketDisorot === p.id;
                  const bisaCheckout =
                    p.id !== "free" &&
                    !(
                      sekarang &&
                      data.tenant.subscriptionStatus === "active" &&
                      data.tenant.subscriptionEndsAt &&
                      new Date(data.tenant.subscriptionEndsAt).getTime() > kueri.dataUpdatedAt
                    );
                  const sedangProses = sibukCheckout && checkout.variables?.plan === p.id;
                  return (
                    <article
                      key={p.id}
                      aria-label={`Paket ${p.name}`}
                      className={cn(
                        "flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4",
                        p.popular && "border-primary shadow-[0_0_0_1px_var(--primary)]",
                        disorot && !p.popular && "border-primary",
                      )}
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-[20px] leading-7 font-semibold">{p.name}</h3>
                          {p.popular && (
                            <Badge variant="untung">
                              <Sparkles aria-hidden="true" />
                              Paling populer
                            </Badge>
                          )}
                          {sekarang && <Badge variant="netral">Paket saat ini</Badge>}
                        </div>
                        <p className="min-h-10 text-sm leading-5 text-muted-foreground">{p.tagline}</p>
                      </div>
                      <div>
                        <p className="text-2xl font-semibold tracking-tight">
                          {rupiah(harga)}
                          <span className="text-sm font-medium tracking-normal text-muted-foreground">
                            {" "}
                            / {siklus === "yearly" ? "tahun" : "bulan"}
                          </span>
                        </p>
                        <p className="min-h-5 text-[13px] text-muted-foreground">
                          {p.id === "free"
                            ? "Tanpa kartu kredit."
                            : siklus === "yearly"
                              ? `Setara ${rupiah(Math.round(p.priceYearly / 12))} per bulan, ditagih setahun sekali.`
                              : `Atau ${rupiah(p.priceYearly)} per tahun (hemat 2 bulan).`}
                        </p>
                      </div>
                      <p className="rounded-lg bg-muted px-3 py-2 text-[13px] leading-5">
                        Hingga <strong className="font-semibold">{p.limits.accounts} akun iklan</strong>,{" "}
                        <strong className="font-semibold">{p.limits.staff} anggota tim</strong>,{" "}
                        <strong className="font-semibold">{angka(p.limits.aiMessages)} pesan AI</strong> per bulan.
                      </p>
                      <ul className="flex flex-col gap-2 text-sm leading-5">
                        {p.features.map((f) => (
                          <li key={f} className="flex gap-2">
                            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto pt-1">
                        {bisaCheckout ? (
                          <Button
                            className="w-full"
                            variant={p.popular || disorot ? "default" : "outline"}
                            disabled={sibukCheckout || simulasi.isPending}
                            onClick={() => checkout.mutate({ plan: p.id as "professional" | "enterprise", cycle: siklus })}
                          >
                            {sedangProses ? "Membuat invoice…" : sekarang ? `Perpanjang ${p.name}` : `Pilih ${p.name}`}
                          </Button>
                        ) : (
                          <Button className="w-full" variant="outline" disabled>
                            {sekarang ? "Paket saat ini" : "Paket gratis"}
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {bagian === "tagihan" && (
            <Kartu>
              {data.invoices.length === 0 ? (
                <Kosong
                  ikon={<ReceiptText className="size-5" />}
                  judul="Belum ada invoice"
                  keterangan="Invoice akan muncul setelah Anda memilih paket berbayar. Pembayaran diproses aman lewat Xendit."
                />
              ) : (
                <DataTable
                  label="Riwayat invoice"
                  kolom={kolomInvoice}
                  baris={data.invoices}
                  kunci={(inv) => String(inv.id)}
                  cari={(inv) => inv.externalId}
                  filter={[
                    {
                      label: "status",
                      nilai: (inv) =>
                        (
                          ({ paid: "Lunas", pending: "Menunggu", expired: "Kedaluwarsa", failed: "Gagal" }) as Record<
                            string,
                            string
                          >
                        )[inv.status] ?? inv.status,
                    },
                  ]}
                />
              )}{" "}
            </Kartu>
          )}{" "}
        </>
      )}

      {/* Dialog hasil checkout */}
      <Dialog
        open={Boolean(hasilCheckout)}
        onOpenChange={(buka) => {
          if (!buka && !simulasi.isPending) setHasilCheckout(null);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {hasilCheckout?.demo ? "Selesaikan pembayaran (simulasi)" : "Selesaikan pembayaran di Xendit"}
            </DialogTitle>
            <DialogDescription>
              {hasilCheckout?.demo
                ? "Xendit tidak dipanggil dalam mode simulasi. Tekan tombol di bawah untuk menandai invoice ini lunas dan mengaktifkan paket."
                : "Buka halaman pembayaran untuk melanjutkan ke Xendit. Paket aktif setelah Xendit mengonfirmasi pembayaran."}
            </DialogDescription>
          </DialogHeader>
          {hasilCheckout && (
            <div className="flex flex-col gap-3 text-sm">
              <dl className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/40 p-3.5">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[13px] text-muted-foreground">Paket</dt>
                  <dd className="font-semibold">
                    {paket.find((p) => p.id === hasilCheckout.invoice.plan)?.name ?? hasilCheckout.invoice.plan}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[13px] text-muted-foreground">Siklus</dt>
                  <dd className="font-semibold">
                    {hasilCheckout.invoice.billingCycle === "yearly" ? "Tahunan" : "Bulanan"}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[13px] text-muted-foreground">Jumlah</dt>
                  <dd className="font-semibold">{rupiah(hasilCheckout.invoice.amount)}</dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[13px] text-muted-foreground">Status</dt>
                  <dd>
                    <BadgeStatusInvoice status={hasilCheckout.invoice.status} />
                  </dd>
                </div>
                <div className="col-span-2 flex flex-col gap-0.5">
                  <dt className="text-[13px] text-muted-foreground">ID eksternal</dt>
                  <dd className="font-mono text-[12px] break-all">{hasilCheckout.invoice.externalId}</dd>
                </div>
              </dl>
              {hasilCheckout.message && (
                <p className="text-[13px] leading-5 text-muted-foreground">{hasilCheckout.message}</p>
              )}
            </div>
          )}
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button variant="outline" onClick={() => setHasilCheckout(null)} disabled={simulasi.isPending}>
              Tutup
            </Button>
            {hasilCheckout?.invoice.invoiceUrl && (
              <Button asChild variant="outline">
                <a href={hasilCheckout.invoice.invoiceUrl} target="_blank" rel="noopener noreferrer">
                  Buka halaman pembayaran
                  <ExternalLink aria-hidden="true" />
                </a>
              </Button>
            )}
            {hasilCheckout?.demo ? (
              <Button
                onClick={() => simulasi.mutate(hasilCheckout.invoice.externalId)}
                disabled={simulasi.isPending || hasilCheckout.invoice.status === "paid"}
              >
                {simulasi.isPending
                  ? "Memproses…"
                  : hasilCheckout.invoice.status === "paid"
                    ? "Sudah lunas"
                    : "Tandai sudah dibayar (simulasi)"}
              </Button>
            ) : hasilCheckout && tombolCek(hasilCheckout.invoice)}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog batalkan langganan */}
      <Dialog open={dialogBatal} onOpenChange={(buka) => !batalkan.isPending && setDialogBatal(buka)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan langganan?</DialogTitle>
            <DialogDescription>
              Perusahaan <strong className="font-semibold text-foreground">{data?.tenant.name}</strong> akan kembali ke paket
              Gratis. Data akun, kampanye, laporan, dan tim tidak dihapus.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button variant="outline" onClick={() => setDialogBatal(false)} disabled={batalkan.isPending}>
              Tetap berlangganan
            </Button>
            <Button variant="destructive" onClick={() => batalkan.mutate()} disabled={batalkan.isPending}>
              {batalkan.isPending ? "Membatalkan…" : "Ya, batalkan langganan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Halaman>
  );
}
