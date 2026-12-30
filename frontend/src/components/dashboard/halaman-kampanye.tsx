"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { DataTable, type Kolom } from "@/components/bersama/tabel";

import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { angka, kali, persen, rupiah } from "@/lib/format";
import { hitungPeriode, type OpsiPeriode } from "@/lib/periode";
import type { KampanyePerforma } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { FilterPeriode } from "./filter-periode";
import { ubahFilter, usePeriodeAnalisis } from "./navigasi-bagian";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Memuat } from "./kartu";
import { BadgeStatusKampanye, PlatformBadge, PLATFORM_META } from "./platform";
import { TanpaIzin } from "./tanpa-izin";

const kolomKampanye = (opsi: OpsiPeriode): Kolom<KampanyePerforma>[] => [
  {
    judul: "Kampanye",
    nilai: (c) => c.name,
    isi: (c) => (
      <span className="flex min-w-0 flex-col">
        <Link
          href={`/dashboard/kampanye/${c.id}?periode=${opsi}`}
          className="truncate font-semibold text-primary underline-offset-2 hover:underline"
        >
          {c.name}
        </Link>
        <span className="truncate text-[13px] leading-5 font-normal text-muted-foreground">
          {c.accountName} · #{c.id}
        </span>
      </span>
    ),
  },
  { judul: "Platform", lebarMinimum: 740, nilai: (c) => c.platform, isi: (c) => <PlatformBadge platform={c.platform} /> },
  { judul: "Status", nilai: (c) => status(c), isi: (c) => <BadgeStatusKampanye status={c.status} /> },
  {
    judul: "Anggaran/hari",
    lebarMinimum: 1090,
    nilai: (c) => c.dailyBudget,
    isi: (c) => rupiah(c.dailyBudget),
    kanan: true,
  },
  { judul: "Belanja", nilai: (c) => c.spend, isi: (c) => rupiah(c.spend), kanan: true },
  { judul: "Nilai Konversi", lebarMinimum: 880, nilai: (c) => c.revenue, isi: (c) => rupiah(c.revenue), kanan: true },
  {
    judul: "ROAS",
    nilai: (c) => c.roas,
    isi: (c) => <span className={cn("font-semibold", c.roas < 1 && "text-destructive")}>{kali(c.roas)}</span>,
    kanan: true,
  },
  { judul: "CTR", lebarMinimum: 1180, nilai: (c) => c.ctrPct, isi: (c) => persen(c.ctrPct, 2), kanan: true },
  { judul: "Konversi", lebarMinimum: 970, nilai: (c) => c.conversions, isi: (c) => angka(c.conversions), kanan: true },
];

const status = (c: KampanyePerforma) =>
  c.status === "ACTIVE" ? "Aktif" : c.status === "PAUSED" ? "Dijeda" : c.status === "ENDED" ? "Berakhir" : c.status;

function ringkasan(_hasil: KampanyePerforma[], daftar: KampanyePerforma[]) {
  if (!daftar.length) return null;
  const spend = daftar.reduce((sum, c) => sum + c.spend, 0);
  const revenue = daftar.reduce((sum, c) => sum + c.revenue, 0);
  const metrik = [
    ["Kampanye dipilih", angka(daftar.length)],
    ["Total belanja", rupiah(spend)],
    ["Nilai konversi", rupiah(revenue)],
    ["ROAS gabungan", kali(spend ? revenue / spend : 0)],
  ];
  const grup = Object.groupBy(daftar, (c) => c.platform);
  return (
    <div className="rounded-lg bg-muted/50 p-3">
      <dl className="grid grid-cols-2 gap-2 @xl/dt:grid-cols-4">
        {metrik.map(([label, nilai]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold wrap-anywhere">{nilai}</dd>
          </div>
        ))}
      </dl>
      {Object.keys(grup).length > 1 && (
        <details className="mt-2 text-xs">
          <summary className="w-fit text-muted-foreground">Rincian per platform</summary>
          {Object.values(grup).map((items) => {
            if (!items?.length) return null;
            const biaya = items.reduce((sum, c) => sum + c.spend, 0);
            const nilai = items.reduce((sum, c) => sum + c.revenue, 0);
            return (
              <div key={items[0].platform} className="mt-2 flex flex-wrap items-center gap-2">
                <PlatformBadge platform={items[0].platform} /> Belanja {rupiah(biaya)} · ROAS{" "}
                {kali(biaya ? nilai / biaya : 0)}
              </div>
            );
          })}
        </details>
      )}
    </div>
  );
}

export function HalamanKampanye() {
  const { boleh } = useAuth();
  const opsi = usePeriodeAnalisis();
  const kolom = useMemo(() => kolomKampanye(opsi), [opsi]);

  const periode = useMemo(() => hitungPeriode(opsi), [opsi]);

  const bolehLihat = boleh("campaigns:view");
  const kueri = useQuery({
    queryKey: ["kampanye", periode.from, periode.to],
    queryFn: () => api.kampanye.list({ from: periode.from, to: periode.to }),
    enabled: bolehLihat,
    placeholderData: keepPreviousData,
  });

  if (!bolehLihat) {
    return (
      <Halaman judul="Kampanye" keterangan="Analisis performa setiap kampanye di seluruh akun iklan.">
        <TanpaIzin izin="campaigns:view" />
      </Halaman>
    );
  }

  const data = kueri.data;

  return (
    <Halaman
      judul="Kampanye"
      keterangan="Pilih kampanye untuk melihat metrik gabungan."
      periode={data?.periode.label}
      aksi={
        <>
          <FilterPeriode nilai={opsi} onChange={(periode) => ubahFilter({ periode })} />
          {kueri.isFetching && <RefreshCw className="size-4 animate-spin" aria-label="Memperbarui" />}
        </>
      }
    >
      {kueri.isLoading && <Memuat kartu={2} />}
      {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {data && (
        <Kartu>
          <DataTable
            label="Kampanye"
            kolom={kolom}
            baris={data.campaigns}
            kunci={(c) => String(c.id)}
            cari={(c) => [c.accountName, c.id, PLATFORM_META[c.platform].nama].join(" ")}
            filter={[
              { label: "platform", nilai: (c) => PLATFORM_META[c.platform].nama },
              { label: "akun", nilai: (c) => c.accountName },
              { label: "status", nilai: status },
            ]}
            ringkasan={ringkasan}
          />
        </Kartu>
      )}
    </Halaman>
  );
}
