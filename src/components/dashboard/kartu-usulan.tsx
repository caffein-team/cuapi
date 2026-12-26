"use client";

import { Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePutuskanUsulan } from "@/lib/api/hooks";
import { rupiah } from "@/lib/format";
import type { Keputusan, Usulan } from "@/lib/tipe";
import { cn } from "@/lib/utils";

const STATUS = {
  menunggu: { nama: "Perlu ditinjau", varian: "awas" },
  disetujui: { nama: "Disetujui", varian: "untung" },
  ditolak: { nama: "Ditolak", varian: "rugi" },
} as const;

export function Anggaran({ label, nilai, baru }: { label: string; nilai: number; baru?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-0.5 rounded-lg p-3", baru ? "bg-accent text-primary" : "bg-muted")}>
      <span className="text-xs leading-4">{label}</span>
      <span className="text-xl leading-7 font-semibold">{rupiah(nilai)}</span>
    </div>
  );
}

export function KartuUsulan({ usulan }: { usulan: Usulan }) {
  const putuskan = usePutuskanUsulan();
  const status = STATUS[usulan.status];
  const pilih = (keputusan: Keputusan) => putuskan.mutate({ id: usulan.id, keputusan });
  const setuju = usulan.status === "disetujui";

  return (
    <section aria-label="Usulan perubahan anggaran" className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base leading-6 font-semibold">{usulan.judul}</h3>
          <p className="text-muted-foreground">
            {usulan.tempat} · <span className="whitespace-nowrap">Usulan #{usulan.id}</span>
          </p>
        </div>
        <Badge variant={status.varian}>{status.nama}</Badge>
      </div>
      <div className="grid gap-2.5 lebar:grid-cols-2">
        <Anggaran label="Anggaran lama / 4 minggu" nilai={usulan.anggaranLama} />
        <Anggaran label="Anggaran baru / 4 minggu" nilai={usulan.anggaranBaru} baru />
      </div>
      {[
        ["Alasan", usulan.alasan],
        ["Risiko", usulan.risiko],
      ].map(([judul, isi]) => (
        <div key={judul} className="flex flex-col gap-0.5">
          <h4 className="text-sm leading-5 font-semibold">{judul}</h4>
          <p className="text-muted-foreground">{isi}</p>
        </div>
      ))}
      {usulan.status === "menunggu" ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={putuskan.isPending} onClick={() => pilih("setuju")}>Setujui perubahan</Button>
          <Button type="button" variant="outline" disabled={putuskan.isPending} onClick={() => pilih("tolak")}>Tolak</Button>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-2.5">
          <div role="status" className={cn("w-full rounded-lg p-3", setuju ? "bg-accent text-primary" : "bg-muted")}>
            <p className="font-semibold">{setuju ? "Perubahan disetujui" : "Usulan ditolak"}</p>
            <p>
              {setuju
                ? `Anggaran contoh ${usulan.tempat} menjadi ${rupiah(usulan.anggaranBaru)} per 4 minggu. Tidak ada yang dikirim ke platform iklan.`
                : `Anggaran contoh tetap ${rupiah(usulan.anggaranLama)} per 4 minggu.`}
            </p>
          </div>
          <Button type="button" variant="outline" disabled={putuskan.isPending} onClick={() => pilih("batal")}>
            <Undo2 aria-hidden="true" />
            Batalkan keputusan
          </Button>
        </div>
      )}
      {putuskan.error && <p role="alert" className="text-destructive">{putuskan.error.message}</p>}
    </section>
  );
}
