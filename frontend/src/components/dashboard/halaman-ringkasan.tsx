"use client";

import { useRingkasan } from "@/lib/api/hooks";
import { Halaman } from "./halaman";
import { Isi } from "./kartu";
import { TampilanRingkasan } from "./tampilan-ringkasan";

export function HalamanRingkasan() {
  const kueri = useRingkasan();
  if (kueri.data) return <TampilanRingkasan data={kueri.data} />;
  return (
    <Halaman judul="Ringkasan" keterangan="Laba toko Anda dari tiga marketplace.">
      <Isi kueri={kueri} kartu={4}>{() => null}</Isi>
    </Halaman>
  );
}
