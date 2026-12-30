import { Bot, FileText, ListChecks, Plug, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { JudulSeksi, Seksi } from "./potongan";

type Fitur = { Ikon: LucideIcon; judul: string; isi: string; label: string };

const FITUR: Fitur[] = [
  {
    Ikon: Plug,
    label: "Unified dashboard",
    judul: "Meta, Google, dan TikTok dalam satu ringkasan",
    isi: "Hubungkan banyak akun iklan per platform. Cuapi menormalkan belanja, tayangan, klik, konversi, dan nilai konversi menjadi satu bahasa: ROAS, CPA, CTR, dan tren harian.",
  },
  {
    Ikon: Bot,
    label: "Agen AI",
    judul: "Tool calling, bukan sekadar tebak-tebakan",
    isi: "Agen memilih dan memanggil alat untuk membaca data kampanye, menghitung diagnosis, dan menyusun draf laporan. Anda bisa membuka langkah yang dipakai beserta argumennya.",
  },
  {
    Ikon: ShieldCheck,
    label: "Human-in-the-loop",
    judul: "Tidak ada anggaran berubah tanpa persetujuan",
    isi: "Agen hanya membuat usulan: jeda kampanye, aktifkan kampanye, atau ubah anggaran harian. Usulan baru dijalankan setelah Anda menekan Setujui, dan semuanya tercatat di log audit.",
  },
  {
    Ikon: Users,
    label: "Tim & RBAC",
    judul: "Undang anggota dan atur peran",
    isi: "Kirim undangan email dan pilih akses tiap anggota. Setiap perusahaan memiliki data dan tim sendiri. Anggota membuat kata sandi saat menerima undangan.",
  },
  {
    Ikon: FileText,
    label: "Laporan",
    judul: "Laporan performa yang bisa langsung dikirim",
    isi: "Susun laporan untuk periode dan platform pilihan. Cuapi menghitung ringkasan eksekutif, KPI, tabel kampanye, diagnosis, dan rekomendasi, lalu mengekspornya ke Markdown.",
  },
  {
    Ikon: ListChecks,
    label: "CRM",
    judul: "Lacak prospek hingga penjualan",
    isi: "Catat prospek dari tiap kampanye, tentukan penanggung jawab, dan jadwalkan tindak lanjut. Bandingkan biaya iklan dengan nilai penjualan yang dicatat tim.",
  },
];

export function Fitur() {
  return (
    <Seksi id="fitur" putih>
      <JudulSeksi
        judul="Semua yang dibutuhkan tim media buying dalam satu tempat"
        keterangan="Dari mengumpulkan metrik tiga platform sampai mengusulkan tindakan yang aman dan bisa diaudit."
      />
      <ul className="grid gap-5 web:grid-cols-3">
        {FITUR.map(({ Ikon, label, judul, isi }) => (
          <li key={judul} className="flex min-w-0 flex-col gap-3 rounded-[14px] border bg-background/60 p-6">
            <div className="flex items-center justify-between gap-2">
              <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Ikon className="size-5" />
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</span>
            </div>
            <h3 className="text-[19px] leading-7 font-semibold tracking-[-0.01em]">{judul}</h3>
            <p className="text-[15px] leading-[25px] text-muted-foreground">{isi}</p>
          </li>
        ))}
      </ul>
    </Seksi>
  );
}
