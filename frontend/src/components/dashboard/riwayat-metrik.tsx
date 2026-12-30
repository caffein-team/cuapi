"use client";

import { useState } from "react";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { angka, kali, persen, rupiah } from "@/lib/format";
import type { BarisRiwayat, RingkasanMetrik, RiwayatMetrik } from "@/lib/tipe";
import { Kartu } from "./kartu";

const hari = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const bulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const label = ({ date }: BarisRiwayat) =>
  date.length === 7 ? bulan.format(new Date(`${date}-01`)) : hari.format(new Date(date));

function metrik(judul: string, key: keyof RingkasanMetrik, format: (n: number) => string): Kolom<BarisRiwayat> {
  return { judul, kanan: true, nilai: (row) => row[key], isi: (row) => format(row[key]) };
}

const kolom: Kolom<BarisRiwayat>[] = [
  { judul: "Periode", nilai: (row) => row.date, isi: label },
  metrik("Belanja iklan", "spend", rupiah),
  metrik("Nilai konversi", "revenue", rupiah),
  metrik("ROAS", "roas", kali),
  metrik("Konversi", "conversions", angka),
  metrik("Tayangan", "impressions", angka),
  metrik("Klik", "clicks", angka),
  metrik("CTR", "ctrPct", (n) => persen(n, 2)),
  metrik("CPC", "cpc", rupiah),
  metrik("CPM", "cpm", rupiah),
  metrik("CVR", "cvrPct", (n) => persen(n, 2)),
  metrik("CPA", "cpa", rupiah),
  metrik("Nilai per konversi", "valuePerConversion", rupiah),
];

export function TabelRiwayat({ history }: { history: RiwayatMetrik }) {
  const [mode, setMode] = useState<keyof RiwayatMetrik>("daily");
  return (
    <Kartu className="gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {mode === "daily"
            ? "Hanya tanggal dengan data tersimpan yang ditampilkan."
            : "Total bulanan hanya mencakup tanggal dalam periode terpilih."}
        </p>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          aria-label="Kelompokkan riwayat"
          value={mode}
          onValueChange={(v) => {
            if (v === "daily" || v === "monthly") setMode(v);
          }}
        >
          <ToggleGroupItem value="daily">Harian</ToggleGroupItem>
          <ToggleGroupItem value="monthly">Bulanan</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {history[mode].length ? (
        <DataTable
          key={mode}
          kunciKolomPertama
          label="Riwayat performa"
          kolom={kolom}
          baris={history[mode]}
          kunci={(row) => row.date}
          cari={label}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Belum ada data tersimpan pada periode ini.</p>
      )}
    </Kartu>
  );
}
