"use client";

import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { api } from "@/lib/api/klien";
import type { KampanyePerforma, Platform } from "@/lib/tipe";
import { FilterPlatform } from "./filter-periode";
import { GagalMuat } from "./kartu";
import { PlatformBadge } from "./platform";

export function PilihKampanye({ id, platform, periode, pilih }: {
  id: number | null;
  platform: Platform | "all";
  periode: { from: string; to: string };
  pilih: (kampanye: KampanyePerforma | null) => void;
}) {
  const [buka, setBuka] = useState(false);
  const [filter, setFilter] = useState(platform);
  const [teks, setTeks] = useState("");
  const kueri = useQuery({
    queryKey: ["kampanye", "pilihan", periode],
    queryFn: () => api.kampanye.list(periode),
    enabled: buka,
  });
  const daftar = kueri.data?.campaigns.filter(c =>
    (filter === "all" || c.platform === filter) && `${c.name} ${c.accountName}`.toLowerCase().includes(teks.trim().toLowerCase()),
  );
  function terapkan(c: KampanyePerforma | null) {
    pilih(c);
    setBuka(false);
  }
  return (
    <Sheet open={buka} onOpenChange={v => { setBuka(v); if (v) { setFilter(platform); setTeks(""); } }}>
      <SheetTrigger asChild>
        <Button><Megaphone aria-hidden="true" />{id ? "Ganti kampanye" : "Pilih kampanye"}</Button>
      </SheetTrigger>
      <SheetContent side="right" className="data-[side=right]:w-full">
        <SheetHeader className="pb-0">
          <SheetTitle>Pilih kampanye</SheetTitle>
          <SheetDescription>Lihat 12 metrik dan riwayat kampanye di dashboard.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 px-4">
          <Input type="search" aria-label="Cari kampanye atau akun" placeholder="Cari kampanye atau akun…" value={teks} onChange={e => setTeks(e.target.value)} />
          <FilterPlatform nilai={filter} onChange={setFilter} />
          <Button variant="outline" onClick={() => terapkan(null)}>Semua kampanye dan platform</Button>
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto border-t p-4">
          {kueri.isLoading && <p>Memuat kampanye…</p>}
          {kueri.error && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}
          {daftar?.length === 0 && <p className="text-muted-foreground">Tidak ada kampanye yang cocok.</p>}
          {daftar?.map(c => (
            <button type="button" key={c.id} aria-pressed={id === c.id} onClick={() => terapkan(c)}
              className="flex w-full flex-col items-start gap-1 rounded-lg border p-3 text-left wrap-anywhere hover:bg-muted aria-pressed:border-primary aria-pressed:bg-accent">
              <span className="font-semibold">{c.name}</span>
              <span className="text-muted-foreground">{c.accountName}</span>
              <PlatformBadge platform={c.platform} />
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
