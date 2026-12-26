import { ChevronRight, MessageCircle, Plug, TrendingDown, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { BatangLaba } from "@/components/bersama/batang";
import { UntungRugi } from "@/components/bersama/untung-rugi";
import { angka, persen, rupiah, rupiahLaba } from "@/lib/format";
import type { Ringkasan, Tindakan } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { GrafikOmzet } from "./grafik-omzet";
import { Halaman } from "./halaman";
import { Berdampingan, JudulKartu, Kartu } from "./kartu";
import { TabelProduk } from "./tabel-produk";

const IKON: Record<Tindakan["jenis"], LucideIcon> = { rugi: TrendingDown, usulan: MessageCircle, integrasi: Plug };

function Hitungan({ nama, nilai, warna }: { nama: string; nilai: string; warna?: "untung" | "rugi" }) {
  return (
    <div className="flex justify-between gap-3 border-t py-2.5">
      <dt className="text-muted-foreground">{nama}</dt>
      <dd className={cn("font-semibold", warna === "untung" && "text-primary", warna === "rugi" && "text-destructive")}>{nilai}</dd>
    </div>
  );
}

export function TampilanRingkasan({ data }: { data: Ringkasan }) {
  const untung = data.labaBersih >= 0;
  const hitung = (baris: { laba: number }[], rugi: boolean) =>
    `${baris.filter((b) => b.laba < 0 === rugi).length} dari ${baris.length}`;

  return (
    <Halaman judul="Ringkasan" keterangan="Laba toko Anda dari tiga marketplace." periode={data.periode}>
      <Berdampingan className="items-stretch">
        <Kartu className="lebar:flex-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-medium text-muted-foreground">Laba bersih</h2>
            <p className={cn("text-[32px] leading-10 font-bold tracking-[-0.02em] luas:text-[40px] luas:leading-12", untung ? "text-primary" : "text-destructive")}>
              {rupiahLaba(data.labaBersih)}
            </p>
            <p className="text-muted-foreground">
              {untung ? "Untung" : "Rugi"} {persen(Math.abs(data.labaBersih / data.omzet) * 100)} dari omzet, setelah semua biaya dan iklan
            </p>
          </div>
          <dl>
            <Hitungan nama="Produk untung" nilai={hitung(data.produk, false)} warna="untung" />
            <Hitungan nama="Produk rugi" nilai={hitung(data.produk, true)} warna="rugi" />
            <Hitungan nama="Marketplace untung" nilai={hitung(data.marketplace, false)} warna="untung" />
            <Hitungan nama="Marketplace rugi" nilai={hitung(data.marketplace, true)} warna="rugi" />
            <Hitungan nama="Unit terjual" nilai={angka(data.unitTerjual)} />
          </dl>
        </Kartu>
        <Kartu className="lebar:flex-7">
          <UntungRugi
            judul={`Toko ${untung ? "untung" : "rugi"} ${rupiah(Math.abs(data.labaBersih))}`}
            keterangan={untung ? "Uang masuk lebih besar dari uang keluar" : "Uang keluar lebih besar dari uang masuk"}
            labelMasuk="Uang masuk, dari omzet"
            labelKeluar={untung ? "Uang keluar, sisanya untung" : "Uang keluar"}
            masuk={data.omzet}
            pengeluaran={[
              { nama: "HPP dan biaya jual", nilai: data.biayaProduk, warna: "biaya" },
              { nama: "Iklan", nilai: data.biayaIklan, warna: "iklan" },
            ]}
          />
        </Kartu>
      </Berdampingan>

      <Kartu className="gap-0 overflow-hidden px-0 pb-0">
        <div className="px-(--card-spacing) pb-4">
          <JudulKartu
            judul="Perlu ditindak"
            keterangan={data.tindakan.length ? `${data.tindakan.length} hal yang memengaruhi laba Anda` : "Tidak ada yang perlu ditindak sekarang."}
          />
        </div>
        <ul>
          {data.tindakan.map((t) => {
            const Ikon = IKON[t.jenis];
            return (
              <li key={t.id} className="border-t">
                <Link href={t.tujuan} className="flex min-h-16 items-center gap-3.5 px-(--card-spacing) py-2 -outline-offset-3 hover:bg-muted">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex size-9 shrink-0 items-center justify-center rounded-lg",
                      t.jenis === "rugi" ? "bg-rugi-lembut text-destructive" : "bg-awas text-awas-teks",
                    )}
                  >
                    <Ikon className="size-[18px]" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold">{t.judul}</span>
                    <span className="text-muted-foreground">{t.keterangan}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Kartu>

      <Berdampingan className="items-stretch">
        <Kartu className="lebar:flex-768">
          <GrafikOmzet harian={data.omzetHarian} mingguan={data.omzetMingguan} periode={data.periode} />
        </Kartu>
        <Kartu className="lebar:flex-352">
          <JudulKartu judul="Laba per marketplace" keterangan="Setelah biaya produk dan iklan" />
          <BatangLaba data={data.marketplace} />
        </Kartu>
      </Berdampingan>

      <Kartu>
        <TabelProduk data={data.produk} />
      </Kartu>
    </Halaman>
  );
}
