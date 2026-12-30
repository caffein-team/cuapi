"use client";

import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { kali, rupiah, rupiahRingkas, tanggalPendek } from "@/lib/format";
import type { Harian } from "@/lib/tipe";

type BarisPayload = { dataKey?: string | number; value?: number | string | null; name?: string; color?: string };

function IsiTooltip({ active, payload, label }: { active?: boolean; payload?: BarisPayload[]; label?: string | number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="flex min-w-[190px] flex-col gap-1.5 rounded-lg border bg-card px-3 py-2.5 text-sm shadow-md">
      <p className="font-semibold">{label}</p>
      {payload.map((item) => {
        const kunci = String(item.dataKey ?? "");
        const angka = typeof item.value === "number" ? item.value : Number(item.value ?? 0);
        const teks = kunci === "roas" ? kali(angka) : rupiah(angka);
        return (
          <p key={kunci} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: item.color }} />
              {item.name}
            </span>
            <span className="font-semibold">{teks}</span>
          </p>
        );
      })}
    </div>
  );
}

export function KeteranganGrafik() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-muted-foreground">
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-0.5 w-4 rounded bg-primary" />
        Nilai konversi
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-0.5 w-4 rounded" style={{ background: "var(--iklan)" }} />
        Belanja iklan
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-0.5 w-4 rounded border-t-2 border-dashed" style={{ borderColor: "var(--omzet)" }} />
        ROAS (sumbu kanan)
      </span>
    </div>
  );
}

export function GrafikTren({ data, tinggi = 230 }: { data: Harian[]; tinggi?: number }) {
  const baris = data.map((d) => ({ ...d, sumbu: tanggalPendek(d.date, false) }));
  return (
    <div className="w-full" style={{ height: tinggi }}>
      <ResponsiveContainer width="100%" height={tinggi} initialDimension={{ width: 320, height: tinggi }}>
        <ComposedChart data={baris} margin={{ top: 8, right: 2, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="isiNilaiKonversi" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="isiBelanjaIklan" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--iklan)" stopOpacity={0.2} />
              <stop offset="100%" stopColor="var(--iklan)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="sumbu"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            minTickGap={24}
            interval="preserveStartEnd"
          />
          <YAxis
            yAxisId="kiri"
            tickLine={false}
            axisLine={false}
            width={58}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            tickFormatter={(v: number) => rupiahRingkas(v)}
          />
          <YAxis
            yAxisId="kanan"
            orientation="right"
            tickLine={false}
            axisLine={false}
            width={40}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            tickFormatter={(v: number) => `${v}x`}
          />
          <Tooltip content={<IsiTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1 }} />
          <Area
            yAxisId="kiri"
            type="monotone"
            dataKey="revenue"
            name="Nilai konversi"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#isiNilaiKonversi)"
            activeDot={{ r: 4 }}
          />
          <Area
            yAxisId="kiri"
            type="monotone"
            dataKey="spend"
            name="Belanja iklan"
            stroke="var(--iklan)"
            strokeWidth={2}
            fill="url(#isiBelanjaIklan)"
            activeDot={{ r: 4 }}
          />
          <Line
            yAxisId="kanan"
            type="monotone"
            dataKey="roas"
            name="ROAS"
            stroke="var(--omzet)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            activeDot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
