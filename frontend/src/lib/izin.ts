/** Label izin yang sama dengan katalog backend (`src/common/permissions.ts`), untuk tampilan saat katalog belum dimuat. */
export const KATALOG_IZIN: { key: string; group: string; label: string }[] = [
  { key: "crm:view", group: "CRM", label: "Melihat prospek, kontak, dan riwayat tindak lanjut" },
  { key: "crm:manage", group: "CRM", label: "Menambah, mengubah, dan menghapus prospek (perlu izin melihat CRM)" },
  { key: "dashboard:view", group: "Dashboard", label: "Melihat ringkasan dashboard" },
  { key: "accounts:view", group: "Akun Iklan", label: "Melihat akun iklan" },
  { key: "accounts:manage", group: "Akun Iklan", label: "Menambah, mengubah, menghapus akun & token" },
  { key: "campaigns:view", group: "Kampanye", label: "Melihat daftar & detail kampanye" },
  { key: "campaigns:sync", group: "Kampanye", label: "Menyinkronkan data kampanye & metrik" },
  { key: "campaigns:manage", group: "Kampanye", label: "Mengubah status & anggaran kampanye langsung" },
  { key: "agent:use", group: "Agen AI", label: "Mengobrol & meminta analisis agen AI" },
  { key: "agent:approve", group: "Agen AI", label: "Menyetujui atau menolak usulan aksi agen" },
  { key: "reports:view", group: "Laporan", label: "Melihat laporan" },
  { key: "reports:manage", group: "Laporan", label: "Membuat & menghapus laporan" },
  { key: "team:manage", group: "Tim & Peran", label: "Mengelola anggota tim dan peran" },
  { key: "billing:manage", group: "Langganan", label: "Mengelola langganan & pembayaran" },
];

const PETA_LABEL = new Map(KATALOG_IZIN.map((i) => [i.key, i.label]));

export function labelIzin(kunci: string): string {
  return PETA_LABEL.get(kunci) ?? kunci;
}

export function kelompokkanIzin<T extends { key: string; group: string; label: string }>(daftar: T[]): { group: string; items: T[] }[] {
  const peta = new Map<string, T[]>();
  for (const item of daftar) {
    const isi = peta.get(item.group) ?? [];
    isi.push(item);
    peta.set(item.group, isi);
  }
  return [...peta.entries()].map(([group, items]) => ({ group, items }));
}
