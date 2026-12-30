"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/klien";
import { waktu } from "@/lib/format";
import type { Undangan } from "@/lib/tipe";
import { GagalMuat } from "./kartu";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogDescription, DialogTitle, DialogFooter } from "@/components/ui/dialog";

const status = (u: Undangan) =>
  ({ pending: "Menunggu", expired: "Kedaluwarsa", accepted: "Diterima", cancelled: "Dibatalkan" })[u.status];
const aktif = (u: Undangan) => u.status === "pending" || u.status === "expired";

export function DaftarUndangan({ kirim, sibuk }: { kirim: (id: number) => void; sibuk: boolean }) {
  const klien = useQueryClient();
  const kueri = useQuery({ queryKey: ["tim", "undangan"], queryFn: api.undangan.list, refetchOnWindowFocus: "always" });
  const [batal, setBatal] = useState<Undangan | null>(null);
  const [proses, setProses] = useState(false);
  const kolom: Kolom<Undangan>[] = [
    {
      judul: "Penerima",
      nilai: (u) => u.email,
      isi: (u) => (
        <div className="wrap-anywhere font-medium">
          {u.email}
          <p className="text-xs font-normal text-muted-foreground">{u.roleName}</p>
        </div>
      ),
    },
    {
      judul: "Status",
      nilai: status,
      isi: (u) => (
        <Badge variant={u.status === "accepted" ? "untung" : u.status === "pending" ? "awas" : "secondary"}>
          {status(u)}
        </Badge>
      ),
    },
    { judul: "Dikirim", nilai: (u) => u.sentAt, isi: (u) => waktu(u.sentAt), lebarMinimum: 820 },
    {
      judul: "Berlaku hingga",
      nilai: (u) => u.expiresAt,
      isi: (u) => (aktif(u) ? waktu(u.expiresAt) : "—"),
      lebarMinimum: 640,
    },
    {
      judul: "Aksi",
      kanan: true,
      isi: (u) =>
        aktif(u) ? (
          <span className="inline-flex flex-wrap gap-1">
            <Button size="sm" variant="outline" disabled={sibuk || proses} onClick={() => kirim(u.id)}>
              Kirim ulang
            </Button>
            <Button
              variant="ghost"
              className="text-destructive"
              size="sm"
              disabled={sibuk || proses}
              onClick={() => setBatal(u)}
            >
              Batalkan
            </Button>
          </span>
        ) : (
          "—"
        ),
    },
  ];
  if (kueri.error) return <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />;
  if (!kueri.data?.length)
    return (
      <p className="text-sm text-muted-foreground">
        {kueri.isLoading ? "Memuat…" : "Belum ada undangan. Pilih Undang anggota untuk mengirim undangan pertama."}
      </p>
    );
  return (
    <>
      <DataTable
        label="Undangan"
        baris={kueri.data}
        kolom={kolom}
        kunci={(u) => String(u.id)}
        cari={(u) => u.roleName}
        filter={[
          { label: "status", nilai: status },
          { label: "peran", nilai: (u) => u.roleName },
        ]}
      />
      <Dialog
        open={!!batal}
        onOpenChange={(v) => {
          if (!v) setBatal(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan undangan?</DialogTitle>
            <DialogDescription>Tautan untuk {batal?.email} akan dinonaktifkan.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatal(null)}>
              Kembali
            </Button>
            <Button
              variant="destructive"
              disabled={proses}
              onClick={async () => {
                if (!batal) return;
                setProses(true);
                try {
                  await api.undangan.batal(batal.id);
                  await klien.invalidateQueries({ queryKey: ["tim", "undangan"] });
                  setBatal(null);
                  toast.success("Undangan dibatalkan.");
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setProses(false);
                }
              }}
            >
              Batalkan undangan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
