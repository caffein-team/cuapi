"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { labelPlatform, rupiah, tanggalPendek, rentangTanggal } from "@/lib/format";
import { hitungPeriode, tanggalJakarta } from "@/lib/periode";
import type { Prospek } from "@/lib/tipe";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Memuat } from "./kartu";
import { NavigasiBagian, usePeriodeAnalisis } from "./navigasi-bagian";
import { EditorProspek, tahap } from "./editor-prospek";
import { TanpaIzin } from "./tanpa-izin";

export function HalamanCrm({ jadwal = false }: { jadwal?: boolean }) {
  const { boleh } = useAuth();
  const kelola = boleh("crm:manage");
  const klien = useQueryClient();
  const kueri = useQuery({ queryKey: ["crm", "prospek"], queryFn: api.crm.list, enabled: boleh("crm:view") });
  const { data } = kueri;
  const [edit, pilih] = useState<Prospek | "baru" | null>(null);
  const cari = useSearchParams();
  const id = Number(cari.get("kampanye"));
  const periode = hitungPeriode(usePeriodeAnalisis());
  if (!boleh("crm:view")) return <TanpaIzin izin="crm:view" />;
  const hari = tanggalJakarta();
  const kampanye = new Map(data?.campaigns.map((k) => [k.id, k]));
  const tim = new Map(data?.members.map((m) => [m.id, m.name]));
  const asal = (p: Prospek) => kampanye.get(p.campaignId ?? 0);
  const sumber = (p: Prospek) => asal(p)?.name ?? "Tanpa kampanye";
  const pemilik = (p: Prospek) => tim.get(p.ownerId ?? 0) ?? "Belum ditugaskan";
  const status = (p: Prospek) => tahap[p.stage];
  const jatuhTempo = (p: Prospek) =>
    !p.followUp ? "Tanpa jadwal" : p.followUp < hari ? "Terlambat" : p.followUp === hari ? "Hari ini" : "Mendatang";
  const kolom: Kolom<Prospek>[] = [
    {
      judul: "Prospek",
      nilai: (p) => p.name,
      isi: (p) => (
        <div className="flex min-w-0 flex-col">
          <button className="truncate text-left font-semibold text-primary hover:underline" onClick={() => pilih(p)}>
            {p.name}
          </button>
          <span className="truncate text-xs text-muted-foreground">{p.phone || p.email}</span>
        </div>
      ),
    },
    {
      judul: "Tahap",
      nilai: status,
      isi: (p) => (
        <Badge variant={p.stage === "won" ? "untung" : p.stage === "qualified" ? "awas" : "secondary"}>{status(p)}</Badge>
      ),
    },
    {
      judul: "Tindak lanjut",
      nilai: (p) => p.followUp ?? "",
      isi: (p) =>
        p.followUp ? (
          <span className={p.followUp < hari ? "font-medium text-destructive" : ""}>
            {tanggalPendek(p.followUp)}
            <span className="block text-xs">{jatuhTempo(p)}</span>
          </span>
        ) : (
          "—"
        ),
    },
    { judul: "Penanggung jawab", nilai: pemilik, isi: (p) => pemilik(p), lebarMinimum: 625 },
    {
      judul: "Kampanye asal",
      nilai: sumber,
      isi: (p) => (
        <div className="truncate @xl/dt:max-w-40" title={sumber(p)}>
          {sumber(p)}
          <div className="truncate text-xs text-muted-foreground">{asal(p) && labelPlatform[asal(p)!.platform]}</div>
        </div>
      ),
      lebarMinimum: 760,
    },
    {
      judul: "Nilai",
      nilai: (p) => p.amount,
      isi: (p) => (p.amount ? rupiah(p.amount) : "—"),
      kanan: true,
      lebarMinimum: 900,
    },
    { judul: "Tanggal masuk", nilai: (p) => p.acquired, isi: (p) => tanggalPendek(p.acquired), lebarMinimum: 1100 },
  ];
  const rows = (data?.leads ?? []).filter(
    (p) =>
      (!id || p.campaignId === id) && (!cari.has("periode") || (p.acquired >= periode.from && p.acquired <= periode.to)),
  );
  const daftar = jadwal ? rows.filter((p) => p.followUp).sort((a, b) => a.followUp!.localeCompare(b.followUp!)) : rows;
  const segarkan = () => void klien.invalidateQueries({ queryKey: ["crm"] });
  return (
    <Halaman
      judul={jadwal ? "Tindak lanjut" : "Prospek CRM"}
      keterangan={
        jadwal
          ? "Jadwal kontak berikutnya, mulai dari yang paling awal."
          : "Pilih nama prospek untuk melihat kontak, tahap penjualan, dan catatan tim."
      }
      aksi={
        !jadwal &&
        kelola && (
          <Button onClick={() => pilih("baru")} disabled={!data}>
            <UserPlus />
            Tambah prospek
          </Button>
        )
      }
    >
      <NavigasiBagian grup="crm" />
      {kueri.isLoading && <Memuat kartu={1} />}
      {kueri.error && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}
      {data && (
        <Kartu className="gap-3">
          {(!!id || cari.has("periode")) && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>
                {kampanye.get(id)?.name ?? "Kampanye"}
                {cari.has("periode") && ` · ${rentangTanggal(periode.from, periode.to)}`}
              </span>
              <Link href="/dashboard/crm" className="text-primary underline">
                Semua prospek
              </Link>
            </div>
          )}
          {daftar.length ? (
            <DataTable
              label={jadwal ? "Tindak lanjut" : "Prospek"}
              kolom={kolom}
              baris={daftar}
              kunci={(p) => String(p.id)}
              cari={(p) => [p.phone, p.email, asal(p)?.account, asal(p)?.platform].join(" ")}
              filter={[
                { label: "tahap", nilai: status },
                { label: "penanggung jawab", nilai: pemilik },
                jadwal ? { label: "jadwal", nilai: jatuhTempo } : { label: "kampanye", nilai: sumber },
              ]}
              hapus={
                kelola && !jadwal
                  ? {
                      pesan: "Prospek terpilih beserta seluruh catatannya akan dihapus. Hasil per kampanye ikut berubah.",
                      jalankan: (p) => api.crm.hapus(p.id),
                      segarkan,
                    }
                  : undefined
              }
            />
          ) : (
            <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
              <h2 className="font-semibold">{jadwal ? "Belum ada jadwal tindak lanjut" : "Belum ada prospek"}</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {jadwal
                  ? "Atur tanggal tindak lanjut dari detail prospek. Prospek yang selesai akan keluar dari daftar ini."
                  : kelola
                    ? "Catat kontak dari formulir iklan atau percakapan penjualan, lalu pilih kampanye asalnya."
                    : "Prospek yang dicatat tim akan tampil di sini."}
              </p>
              {jadwal && (
                <Button asChild variant="outline">
                  <Link href="/dashboard/crm">Lihat prospek</Link>
                </Button>
              )}
            </div>
          )}
        </Kartu>
      )}
      {edit && data && (
        <EditorProspek
          data={data}
          prospek={edit === "baru" ? undefined : edit}
          idKampanye={kampanye.get(id)?.id}
          tutup={() => pilih(null)}
          kelola={kelola}
          jadwal={jadwal}
        />
      )}
    </Halaman>
  );
}
