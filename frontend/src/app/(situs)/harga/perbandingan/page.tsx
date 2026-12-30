import type { Metadata } from "next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { Ada, Seksi } from "@/components/situs/potongan";

export const metadata: Metadata = {
  title: "Perbandingan paket",
  description: "Bandingkan paket Gratis, Profesional, dan Enterprise Cuapi. Bayar bulanan atau tahunan lewat Xendit.",
};

type Sel = string | boolean;

const ISI: [string, Sel, Sel, Sel][] = [
  ["Akun iklan (Meta, Google, TikTok)", "1", "10", "50"],
  ["Anggota tim", "1", "5", "25"],
  ["Pesan agen AI per bulan", "20", "500", "5.000"],
  ["Dashboard metrik tiga platform", true, true, true],
  ["Agen AI dengan tool calling & jejak langkah", true, true, true],
  ["Usulan aksi + persetujuan manusia", true, true, true],
  ["Laporan performa", "Mingguan", "Tanpa batas + ekspor Markdown", "Tanpa batas + ekspor Markdown"],
  ["Peran & izin kustom", false, true, true],
  ["Sinkronisasi data", "Harian", "Harian", "Harian, prioritas"],
  ["Dukungan prioritas & pendampingan onboarding", false, false, true],
];

const tulis = (nilai: Sel) => (typeof nilai === "string" ? nilai : <Ada nilai={nilai} />);

export default function Perbandingan() {
  return (
    <Seksi className="py-6 web:py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Perbandingan paket</h1>
        <Link href="/harga" className="text-sm font-medium text-primary hover:underline">
          Lihat harga dan pilih paket
        </Link>
      </div>
      <div className="rounded-[10px] border bg-card px-4 py-3 web:px-6">
        <Table aria-label="Perbandingan isi paket" className="min-w-2xl table-fixed">
          <TableHeader>
            <TableRow>
              {["Isi", "Gratis", "Profesional", "Enterprise"].map((nama) => (
                <TableHead key={nama}>{nama}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {ISI.map(([nama, ...sel]) => (
              <TableRow key={nama}>
                <th scope="row" className="p-2 text-left font-medium">
                  {nama}
                </th>
                {sel.map((nilai, i) => (
                  <TableCell key={i} className="whitespace-normal">
                    {tulis(nilai)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="max-w-[820px] text-sm leading-[21px] text-muted-foreground">
        Selama demo, batas paket belum berlaku. Akses fitur mengikuti izin anggota tim.
      </p>
    </Seksi>
  );
}
