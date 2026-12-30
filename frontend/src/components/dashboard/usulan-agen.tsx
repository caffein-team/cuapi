"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CirclePlay, CirclePause, ShieldAlert, TriangleAlert, Wallet, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { rupiah, waktu, waktuRelatif } from "@/lib/format";
import type { UsulanAgen } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { BadgeStatusUsulan } from "./platform";

const INFO_AKSI: Record<string, { label: string; Ikon: typeof Wallet; kelas: string }> = {
  pause_campaign: { label: "Jeda kampanye", Ikon: CirclePause, kelas: "bg-rugi-lembut text-destructive" },
  activate_campaign: { label: "Aktifkan kampanye", Ikon: CirclePlay, kelas: "bg-accent text-accent-foreground" },
  update_budget: { label: "Ubah anggaran harian", Ikon: Wallet, kelas: "bg-awas text-awas-teks" },
};

export function efekUsulan(usulan: UsulanAgen): string {
  if (usulan.actionType === "pause_campaign") return "Status kampanye diubah menjadi Dijeda.";
  if (usulan.actionType === "activate_campaign") return "Status kampanye diubah menjadi Aktif.";
  if (usulan.actionType === "update_budget") {
    const nilai = Number(usulan.payload?.newDailyBudget);
    if (Number.isFinite(nilai) && nilai > 0) return `Anggaran harian diubah menjadi ${rupiah(Math.round(nilai))}.`;
    return "Anggaran harian kampanye diperbarui.";
  }
  return "Tindakan dijalankan pada kampanye terkait.";
}

export const labelAksi = (aksi: string) => INFO_AKSI[aksi]?.label ?? aksi;

function kelasEfek(usulan: UsulanAgen) {
  return INFO_AKSI[usulan.actionType] ?? { label: usulan.actionType, Ikon: Wallet, kelas: "bg-muted text-muted-foreground" };
}

function segarkanTerkait(klien: ReturnType<typeof useQueryClient>) {
  for (const kunci of [["proposals"], ["ringkasan"], ["kampanye"], ["kampanye-detail"], ["akun"], ["agent-threads"], ["agent-thread"], ["agent-audit"]]) {
    void klien.invalidateQueries({ queryKey: kunci });
  }
}

/** Kartu satu usulan agen, lengkap dengan dialog persetujuan dan form penolakan (human-in-the-loop). */
export function KartuUsulanAgen({ usulan, sorot = false }: { usulan: UsulanAgen; sorot?: boolean }) {
  const { boleh } = useAuth();
  const klien = useQueryClient();
  const [dialogSetuju, setDialogSetuju] = useState(false);
  const [modeTolak, setModeTolak] = useState(false);
  const [alasan, setAlasan] = useState("");

  const bisaPutuskan = usulan.status === "pending" && boleh("agent:approve");
  const { label, Ikon, kelas } = kelasEfek(usulan);

  const setujui = useMutation({
    mutationFn: () => api.agen.approve(usulan.id),
    onSuccess: (res) => {
      toast.success(res.message || "Usulan disetujui dan dijalankan.", {
        description: res.campaign ? `Kampanye #${res.campaign.id}: status ${res.campaign.status === "ACTIVE" ? "Aktif" : res.campaign.status === "PAUSED" ? "Dijeda" : res.campaign.status}, anggaran ${rupiah(res.campaign.dailyBudget)}.` : undefined,
      });
      setDialogSetuju(false);
      segarkanTerkait(klien);
    },
    onError: (err) => toast.error(err.message),
  });

  const tolak = useMutation({
    mutationFn: () => api.agen.reject(usulan.id, alasan.trim() || undefined),
    onSuccess: (res) => {
      toast.success(res.message || "Usulan ditolak.");
      setModeTolak(false);
      setAlasan("");
      segarkanTerkait(klien);
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <article
      className={cn(
        "flex flex-col gap-2.5 rounded-xl border bg-card p-3.5 text-[15px] leading-[22px]",
        sorot && usulan.status === "pending" && "border-awas-garis bg-awas/45",
      )}
    >
      <div className="flex items-start gap-2.5">
        <span aria-hidden="true" className={cn("mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg", kelas)}>
          <Ikon className="size-[18px]" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <h3 className="min-w-0 text-sm leading-5 font-semibold break-words">{usulan.title}</h3>
            <BadgeStatusUsulan status={usulan.status} />
          </div>
          <p className="text-[13px] leading-5 text-muted-foreground">
            {label}
            {usulan.campaignId ? (
              <>
                {" · "}
                <Link href={`/dashboard/kampanye/${usulan.campaignId}`} className="font-medium text-primary underline-offset-2 hover:underline">
                  {usulan.campaignName ?? `Kampanye #${usulan.campaignId}`}
                </Link>
              </>
            ) : null}
          </p>
        </div>
      </div>

      <p className="text-sm leading-[21px] text-foreground/90">{usulan.description}</p>

      <div className="flex flex-col gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-[13px] leading-5">
        <p>
          <span className="font-semibold">Alasan: </span>
          <span className="text-muted-foreground">{usulan.rationale}</span>
        </p>
        <p className="flex items-start gap-1.5">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-awas-teks" />
          <span>
            <span className="font-semibold">Risiko: </span>
            <span className="text-muted-foreground">{usulan.risk}</span>
          </span>
        </p>
        <p>
          <span className="font-semibold">Jika disetujui: </span>
          <span className="text-muted-foreground">{efekUsulan(usulan)}</span>
        </p>
      </div>

      {usulan.result && (
        <p className="flex items-start gap-1.5 rounded-lg border bg-background px-3 py-2 text-[13px] leading-5">
          {usulan.status === "approved" ? (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          ) : (
            <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          )}
          <span className="min-w-0 break-words">{usulan.result}</span>
        </p>
      )}

      {usulan.status === "pending" && !boleh("agent:approve") && (
        <p className="flex items-start gap-1.5 text-[13px] leading-5 text-muted-foreground">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Menunggu persetujuan pengguna dengan izin setujui usulan (agent:approve).
        </p>
      )}

      {modeTolak ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`alasan-tolak-${usulan.id}`} className="text-[13px] font-medium">
            Alasan penolakan <span className="font-normal text-muted-foreground">(opsional)</span>
          </label>
          <Textarea
            id={`alasan-tolak-${usulan.id}`}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="Contoh: masih ada promo akhir pekan, evaluasi minggu depan."
            maxLength={500}
            rows={2}
            className="min-h-16 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" size="sm" className="min-h-9" onClick={() => tolak.mutate()} disabled={tolak.isPending}>
              {tolak.isPending ? "Menolak…" : "Kirim penolakan"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-9"
              onClick={() => {
                setModeTolak(false);
                setAlasan("");
              }}
              disabled={tolak.isPending}
            >
              Batal
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5">
          {bisaPutuskan && (
            <>
              <Button size="sm" className="min-h-9" onClick={() => setDialogSetuju(true)}>
                <CheckCircle2 aria-hidden="true" />
                Setujui & jalankan
              </Button>
              <Button variant="outline" size="sm" className="min-h-9" onClick={() => setModeTolak(true)}>
                Tolak
              </Button>
            </>
          )}
          <span className="ml-auto text-[12px] text-muted-foreground" title={waktu(usulan.createdAt)}>
            {waktuRelatif(usulan.createdAt)}
          </span>
        </div>
      )}

      <Dialog open={dialogSetuju} onOpenChange={(buka) => !setujui.isPending && setDialogSetuju(buka)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Setujui usulan ini?</DialogTitle>
            <DialogDescription>
              Agen akan menjalankan tindakan berikut pada kampanye{" "}
              <strong className="font-semibold text-foreground">{usulan.campaignName ?? `#${usulan.campaignId}`}</strong>: {efekUsulan(usulan)}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 rounded-lg border bg-muted/50 px-3 py-2.5 text-sm leading-5">
            <p className="font-semibold">{usulan.title}</p>
            <p className="text-muted-foreground">{usulan.rationale}</p>
            <p className="text-[13px] text-muted-foreground">
              <span className="font-semibold text-foreground">Risiko: </span>
              {usulan.risk}
            </p>
          </div>
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button variant="outline" onClick={() => setDialogSetuju(false)} disabled={setujui.isPending}>
              Batal
            </Button>
            <Button onClick={() => setujui.mutate()} disabled={setujui.isPending}>
              {setujui.isPending ? "Menjalankan…" : "Ya, setujui & jalankan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
