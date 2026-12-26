"use client";

import { Pause, Play } from "lucide-react";
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Area, CartesianGrid, ComposedChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { rupiah } from "@/lib/format";
import type { TitikOmzet } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { gerakDikurangi, useGerak } from "./gerak";
import { JudulKartu } from "./kartu";

const KONFIG = { omzet: { label: "Omzet", color: "var(--omzet)" } } satisfies ChartConfig;

/** Ruang di sekitar bidang grafik. Lapisan penunjuk memakai angka yang sama. */
const RUANG = { atas: 10, kanan: 8, bawah: 28, kiri: 44 };

type Interval = "7 hari" | "28 hari" | "Mingguan";

/** Garis skala yang bulat: 0, 2, 4 jt atau 0, 10, 20 jt. */
function skala(maks: number) {
  const mentah = maks / 2;
  const pangkat = 10 ** Math.floor(Math.log10(mentah));
  const langkah = ([10, 5, 2, 1].find((k) => k * pangkat <= mentah) ?? 1) * pangkat;
  const garis = [];
  for (let n = 0; n <= maks; n += langkah) garis.push(n);
  return { garis, puncak: maks * 1.125 };
}

export function GrafikOmzet({ harian, mingguan, periode }: { harian: TitikOmzet[]; mingguan: TitikOmzet[]; periode: string }) {
  const deret = useMemo<Record<Interval, { data: TitikOmzet[]; sebelumnya: string }>>(
    () => ({
      "7 hari": { data: harian.slice(-7), sebelumnya: "hari sebelumnya" },
      "28 hari": { data: harian, sebelumnya: "hari sebelumnya" },
      Mingguan: { data: mingguan, sebelumnya: "minggu sebelumnya" },
    }),
    [harian, mingguan],
  );
  const [interval, setInterval] = useState<Interval>("28 hari");
  const [pilihan, setPilihan] = useState<number | null>(null);
  const { posisi, jalan, mulai, henti } = useGerak(harian.length - 1);

  const { data, sebelumnya } = deret[interval];
  const akhir = data.length - 1;
  const ujung = Math.min(posisi, akhir);
  const t = pilihan !== null && !jalan ? pilihan : ujung;
  const { garis, puncak } = useMemo(() => skala(Math.max(...data.map((d) => d.omzet))), [data]);

  const nilaiDi = (x: number) => {
    const a = data[Math.floor(x)].omzet;
    const b = data[Math.min(akhir, Math.floor(x) + 1)].omzet;
    return a + (b - a) * (x % 1);
  };
  const titik = data.slice(0, Math.floor(ujung) + 1).map((d, x) => ({ x, omzet: d.omzet }));
  if (ujung % 1) titik.push({ x: ujung, omzet: nilaiDi(ujung) });

  const i = Math.floor(t);
  const lalu = i > 0 ? data[i - 1].omzet : null;
  const beda = lalu ? Math.round(((data[i].omzet - lalu) / lalu) * 100) : null;
  const teksBeda =
    beda === null ? "" : beda === 0 ? `Sama dengan ${sebelumnya}` : `${beda > 0 ? "Naik" : "Turun"} ${Math.abs(beda)}% dari ${sebelumnya}`;

  const pilihInterval = (baru: Interval) => {
    const akhirBaru = deret[baru].data.length - 1;
    setInterval(baru);
    setPilihan(null);
    if (gerakDikurangi()) henti(akhirBaru);
    else mulai(akhirBaru);
  };

  const tunjuk = (e: PointerEvent<HTMLDivElement>) => {
    if (jalan) return;
    const kotak = e.currentTarget.getBoundingClientRect();
    const ke = Math.round(((e.clientX - kotak.left) / kotak.width) * akhir);
    setPilihan(Math.max(0, Math.min(ke, Math.floor(ujung))));
  };

  const tombol = (e: KeyboardEvent) => {
    const ke = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, Home: 0, End: akhir }[e.key];
    if (ke === undefined) return;
    e.preventDefault();
    henti(akhir);
    setPilihan(Math.max(0, Math.min(akhir, ke)));
  };

  const label = [...new Set([0, 1, 2, 3].map((k) => Math.round((k * akhir) / 3)))];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <JudulKartu judul="Pergerakan omzet" keterangan={`Penjualan dari tiga marketplace, ${periode}`} />
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Interval waktu" className="flex rounded-[9px] border bg-muted">
            {(Object.keys(deret) as Interval[]).map((nama) => (
              <button
                key={nama}
                type="button"
                aria-pressed={nama === interval}
                onClick={() => pilihInterval(nama)}
                className={cn(
                  "min-h-11 rounded-lg px-3 text-sm font-medium",
                  nama === interval ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {nama}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={jalan ? "Jeda pergerakan" : "Putar pergerakan"}
            onClick={() => {
              if (jalan) return henti();
              setPilihan(null);
              mulai(akhir, ujung < akhir ? ujung : 0);
            }}
          >
            {jalan ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </Button>
        </div>
      </div>

      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <span className="text-xl leading-7 font-semibold">{rupiah(data[i].omzet)}</span>
        <span className="text-muted-foreground">{data[i].label}</span>
        <span className={cn("font-medium", !beda ? "text-muted-foreground" : beda > 0 ? "text-primary" : "text-destructive")}>{teksBeda}</span>
      </p>

      <div className="relative">
        <ChartContainer config={KONFIG} aria-hidden="true" className="aspect-auto h-[228px] w-full">
          <ComposedChart data={titik} accessibilityLayer={false} margin={{ top: RUANG.atas, right: RUANG.kanan, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <YAxis
              width={RUANG.kiri}
              domain={[0, puncak]}
              ticks={garis}
              tickFormatter={(n: number) => `${n / 1_000_000} jt`}
              axisLine={false}
              tickLine={false}
            />
            <XAxis
              dataKey="x"
              type="number"
              domain={[0, akhir]}
              ticks={label}
              height={RUANG.bawah}
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={({ x, y, payload }) => (
                <text
                  x={x}
                  y={Number(y) + 12}
                  textAnchor={payload.value === 0 ? "start" : payload.value === akhir ? "end" : "middle"}
                  className="fill-muted-foreground"
                >
                  {data[payload.value]?.label}
                </text>
              )}
            />
            <Area
              dataKey="omzet"
              type="linear"
              stroke="var(--color-omzet)"
              strokeWidth={2.5}
              fill="var(--color-omzet)"
              fillOpacity={0.12}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
            <ReferenceLine x={t} stroke="var(--input)" />
            <ReferenceDot x={t} y={nilaiDi(t)} r={5} fill="var(--color-omzet)" stroke="var(--card)" strokeWidth={2} />
          </ComposedChart>
        </ChartContainer>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Pergerakan omzet, geser untuk melihat tiap waktu"
          aria-valuemin={1}
          aria-valuemax={akhir + 1}
          aria-valuenow={i + 1}
          aria-valuetext={[data[i].label, rupiah(data[i].omzet), teksBeda].filter(Boolean).join(", ")}
          onKeyDown={tombol}
          onPointerMove={tunjuk}
          onPointerDown={tunjuk}
          onPointerLeave={() => setPilihan(null)}
          className="absolute cursor-crosshair touch-pan-y rounded"
          style={{ top: RUANG.atas, right: RUANG.kanan, bottom: RUANG.bawah, left: RUANG.kiri }}
        />
      </div>
    </>
  );
}
