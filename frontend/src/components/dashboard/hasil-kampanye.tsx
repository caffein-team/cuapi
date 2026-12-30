"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { kali, labelPlatform, persen, rentangTanggal, rupiah } from "@/lib/format";
import { hitungPeriode } from "@/lib/periode";
import type { HasilCrm } from "@/lib/tipe";
import { FilterPeriode } from "./filter-periode";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Memuat } from "./kartu";
import { NavigasiBagian, ubahFilter, usePeriodeAnalisis } from "./navigasi-bagian";
import { TanpaIzin } from "./tanpa-izin";

export function HasilKampanye() {
  const { boleh } = useAuth();
  const opsi = usePeriodeAnalisis();
  const periode = hitungPeriode(opsi);
  const izin = ["crm:view", "campaigns:view"].find((p) => !boleh(p));
  const kueri = useQuery({ queryKey: ["crm", "hasil", periode], queryFn: () => api.crm.hasil(periode), enabled: !izin });
  if (izin) return <TanpaIzin izin={izin} />;
  const biaya = (r: HasilCrm) => (r.count && r.spend !== null ? r.spend / r.count : -1);
  const rasio = (r: HasilCrm) => (r.count ? (100 * r.won) / r.count : -1);
  const roas = (r: HasilCrm) => (r.spend ? r.revenue / r.spend : -1);
  const kolom: Kolom<HasilCrm>[] = [
    {
      judul: "Kampanye",
      nilai: (r) => r.name,
      isi: (r) => (
        <div className="flex min-w-0 flex-col @xl/dt:max-w-48 @5xl/dt:max-w-72">
          <Link
            href={`/dashboard/crm?kampanye=${r.id}&periode=${opsi}`}
            className="line-clamp-2 font-semibold text-primary hover:underline" title={r.name}
          >
            {r.name}
          </Link>
          <span className="truncate text-xs text-muted-foreground" title={r.account}>
            {labelPlatform[r.platform]} · {r.account}
          </span>
        </div>
      ),
    },
    { judul: "Prospek", nilai: (r) => r.count, isi: (r) => r.count, kanan: true },
    { judul: "Berhasil", nilai: (r) => r.won, isi: (r) => r.won, kanan: true },
    { judul: "Konversi", nilai: rasio, isi: (r) => (rasio(r) < 0 ? "—" : persen(rasio(r))), kanan: true, lebarMinimum: 800 },
    { judul: "Penjualan", nilai: (r) => r.revenue, isi: (r) => rupiah(r.revenue), kanan: true },
    {
      judul: "Belanja iklan",
      nilai: (r) => r.spend ?? -1,
      isi: (r) => (r.spend === null ? "—" : rupiah(r.spend)),
      kanan: true,
      lebarMinimum: 920,
    },
    {
      judul: "Biaya/prospek",
      nilai: biaya,
      isi: (r) => (biaya(r) < 0 ? "—" : rupiah(Math.round(biaya(r)))),
      kanan: true,
      lebarMinimum: 700,
    },
    { judul: "ROAS CRM", nilai: roas, isi: (r) => (roas(r) < 0 ? "—" : kali(roas(r))), kanan: true, lebarMinimum: 625 },
  ];
  return (
    <Halaman
      judul="Hasil per kampanye"
      keterangan="Bandingkan belanja iklan dengan penjualan dari prospek yang masuk pada periode ini."
      periode={rentangTanggal(periode.from, periode.to)}
      aksi={<FilterPeriode nilai={opsi} onChange={(periode) => ubahFilter({ periode })} />}
    >
      <NavigasiBagian grup="crm" />
      {kueri.isLoading && <Memuat kartu={1} />}
      {kueri.error && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}
      {kueri.data && (
        <Kartu className="gap-3">
          {kueri.data.length ? (
            <>
              <DataTable
                label="Hasil per kampanye"
                kolom={kolom}
                baris={kueri.data}
                kunci={(r) => String(r.id)}
                cari={(r) => r.account}
                filter={[
                  { label: "platform", nilai: (r) => labelPlatform[r.platform] },
                  { label: "akun", nilai: (r) => r.account },
                ]}
              />
              <p className="text-xs text-muted-foreground">
                Penjualan hanya mencakup prospek berstatus Berhasil. ROAS CRM = nilai penjualan ÷ belanja iklan. Tanda —
                berarti data belum tersedia atau pembagi nol.
              </p>
            </>
          ) : (
            <p className="text-sm">Belum ada kampanye. Sinkronkan akun iklan terlebih dahulu.</p>
          )}
        </Kartu>
      )}
    </Halaman>
  );
}
