"use client";

import { Select, SelectItem } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { OPSI_PERIODE, type OpsiPeriode } from "@/lib/periode";
import type { Platform } from "@/lib/tipe";
import { cn } from "@/lib/utils";

type Filter<T> = { nilai: T; onChange: (nilai: T) => void; className?: string };

export function FilterPeriode({ nilai, onChange, className }: Filter<OpsiPeriode>) {
  return (
    <ToggleGroup type="single" variant="outline" spacing={0} aria-label="Pilih periode" className={className}
      value={nilai} onValueChange={(v) => { if (v) onChange(v as OpsiPeriode); }}>
      {OPSI_PERIODE.map((opsi) => <ToggleGroupItem key={opsi.nilai} value={opsi.nilai} className="text-xs sm:text-sm">{opsi.label}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

export function FilterPlatform({ nilai, onChange, className }: Filter<"all" | Platform>) {
  return (
    <Select aria-label="Filter platform" value={nilai} onValueChange={onChange} className={cn("w-fit min-w-36", className)}>
      <SelectItem value="all">Semua platform</SelectItem>
      <SelectItem value="meta">Meta Ads</SelectItem>
      <SelectItem value="google">Google Ads</SelectItem>
      <SelectItem value="tiktok">TikTok Ads</SelectItem>
    </Select>
  );
}
