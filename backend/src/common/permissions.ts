export const PERMISSIONS = [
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
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];
export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map((p) => p.key);
