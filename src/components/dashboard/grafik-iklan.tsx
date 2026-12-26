"use client";

import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, type ChartConfig } from "@/components/ui/chart";
import { juta } from "@/lib/format";
import type { PerformaIklan } from "@/lib/tipe";

const KONFIG = {
  laba: { label: "Laba", color: "var(--primary)" },
  iklan: { label: "Iklan", color: "var(--iklan)" },
} satisfies ChartConfig;

const tulis = (nilai: unknown) => juta(Number(nilai));

export function GrafikIklan({ data }: { data: PerformaIklan["mingguan"] }) {
  const ringkas = data.map((d) => `${d.label}: iklan ${juta(d.iklan)}, laba ${juta(d.laba)}`).join(". ");
  return (
    <div role="img" aria-label={ringkas}>
      <ChartContainer config={KONFIG} className="aspect-auto h-[264px] w-full">
        <BarChart data={data} accessibilityLayer={false} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} interval={0} />
          <Bar dataKey="laba" stackId="a" fill="var(--color-laba)" maxBarSize={80} isAnimationActive={false}>
            <LabelList dataKey="laba" position="center" formatter={tulis} className="fill-primary-foreground font-semibold" />
          </Bar>
          <Bar dataKey="iklan" stackId="a" fill="var(--color-iklan)" radius={[4, 4, 0, 0]} maxBarSize={80} isAnimationActive={false}>
            <LabelList dataKey="iklan" position="center" formatter={tulis} className="fill-[#16202e] font-medium" />
          </Bar>
          <ChartLegend content={<ChartLegendContent />} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
