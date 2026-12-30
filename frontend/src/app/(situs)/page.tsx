import { CheckCircle2, FileText, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Fitur } from "@/components/situs/fitur";
import { Hero } from "@/components/situs/hero";
import { PaketBeranda } from "@/components/situs/pilihan-harga";
import { DaftarCentang, JudulSeksi, JudulUtama, Seksi, TanyaJawab, WADAH } from "@/components/situs/potongan";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Cuapi | Dashboard iklan Meta, Google, TikTok dengan agen AI" },
  description:
    "Cuapi menyatukan metrik Meta Ads, Google Ads, dan TikTok Ads dalam satu dashboard, dengan agen AI yang mengusulkan tindakan dan menunggu persetujuan Anda.",
};

const LANGKAH: [string, string][] = [
  ["Daftar & verifikasi", "Buat workspace perusahaan, verifikasi email dengan kode OTP 6 digit atau masuk dengan Google."],
  ["Hubungkan akun iklan", "Tambahkan akun Meta, Google, dan TikTok beserta token aksesnya. Mode demo langsung mengisi kampanye contoh."],
  ["Tanya agen AI", "Minta ringkasan, diagnosis kampanye rugi, atau draf laporan. Semua langkah dan alat yang dipakai terlihat."],
  ["Setujui & bagikan", "Tinjau risiko tiap usulan sebelum dijalankan, lalu buat laporan performa dan ekspor ke Markdown."],
];

const ALUR: { Ikon: typeof Sparkles; judul: string; isi: string }[] = [
  {
    Ikon: Sparkles,
    judul: "Agen mengusulkan",
    isi: "Berdasarkan metrik kampanye, agen menulis usulan berisi alasan, risiko, dan dampaknya — misalnya menjeda kampanye dengan ROAS 0,6x atau menaikkan anggaran kampanye terbaik.",
  },
  {
    Ikon: UserCheck,
    judul: "Anda meninjau bukti",
    isi: "Setiap usulan menunggu di panel persetujuan. Hanya pengguna dengan izin agent:approve yang dapat menyetujui atau menolak, dan alasan penolakan ikut tersimpan.",
  },
  {
    Ikon: ShieldCheck,
    judul: "Dijalankan & diaudit",
    isi: "Setelah disetujui, perubahan diterapkan ke data kampanye workspace dan dicatat di log audit: siapa memutuskan apa, kapan, dan hasilnya.",
  },
];

const PERTANYAAN: [string, string][] = [
  [
    "Apa yang dimaksud menyatukan Meta, Google, dan TikTok Ads?",
    "Anda dapat menambahkan banyak akun iklan untuk tiap platform. Cuapi menyimpan token akses (terenkripsi AES-256-GCM), menarik kampanye dan metrik harian, lalu menormalkannya ke satu skema dengan campaign_id sehingga analisis, grafik, dan laporan memakai bahasa yang sama: belanja, nilai konversi, ROAS, CPA, CTR.",
  ],
  [
    "Apakah agen AI bisa mengubah anggaran iklan sendiri?",
    "Tidak. Agen hanya dapat memanggil alat baca, membuat draf laporan, atau membuat usulan tertunda. Usulan baru dijalankan setelah pengguna dengan izin agent:approve menekan Setujui. Pada mode demo bawaan, perubahan diterapkan pada data kampanye di workspace Cuapi dan dicatat di log audit.",
  ],
  [
    "Bagaimana cara menggunakan Gemini di Cuapi?",
    "Buka Profil → Agen AI, masukkan API key Google AI Studio Anda, lalu muat dan pilih model Gemini. Kuota dan biaya mengikuti proyek Google Anda. Tanpa kunci, agen tetap bisa menjalankan alat lewat aturan lokal.",
  ],
  [
    "Bagaimana data perusahaan saya dipisahkan dari perusahaan lain?",
    "Setiap pengguna terhubung ke satu perusahaan. Admin mengundang anggota melalui email dan mengatur akses mereka ke kampanye, kontak CRM, laporan, agen, dan tagihan.",
  ],
  [
    "Bagaimana verifikasi email bekerja?",
    "Saat mendaftar, akun dibuat dalam status menunggu verifikasi. Cuapi mengirim kode OTP 6 digit yang berlaku 10 menit dan disimpan dalam bentuk hash. Login diblokir sampai email terverifikasi. Bila SMTP belum dikonfigurasi, kode ditampilkan di halaman verifikasi sebagai mode pengembangan.",
  ],
  [
    "Apakah angkanya data asli atau data contoh?",
    "Secara bawaan backend berjalan dalam mode demo (ADS_MODE=demo): akun baru otomatis memiliki kampanye dan metrik sintetis yang deterministik supaya semua fitur bisa dicoba tanpa kredensial iklan. Dengan ADS_MODE=live dan token yang valid, adapter penyedia menarik metrik dari API Meta, Google, dan TikTok.",
  ],
  [
    "Bagaimana pembayaran langganan diproses?",
    "Paket berbayar ditagihkan lewat invoice Xendit dalam Rupiah. Status paket berubah otomatis setelah webhook Xendit diterima. Bila kunci Xendit belum diatur, mode simulasi memungkinkan invoice ditandai lunas dari halaman Langganan.",
  ],
  [
    "Apakah laporan bisa diekspor?",
    "Ya. Laporan performa berisi ringkasan eksekutif, KPI, rincian kampanye, diagnosis, dan rekomendasi. Anda dapat mengunduhnya sebagai berkas Markdown untuk dikirim ke klien atau manajemen.",
  ],
];

export default function Beranda() {
  return (
    <>
      <Hero />
      <Fitur />
      <PaketBeranda />

      <Seksi>
        <JudulSeksi
          judul="Empat langkah dari daftar sampai laporan siap kirim"
          keterangan="Tidak perlu memasang pelacak tambahan atau menggabungkan spreadsheet secara manual."
        />
        <ol className="grid gap-7 web:grid-cols-4">
          {LANGKAH.map(([judul, isi], i) => (
            <li key={judul} className="flex flex-col gap-2.5 border-t-2 border-primary pt-5">
              <span
                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground"
              >
                {i + 1}
              </span>
              <h3 className="text-lg leading-[26px] font-semibold">{judul}</h3>
              <p className="text-[15px] leading-[25px] text-muted-foreground">{isi}</p>
            </li>
          ))}
        </ol>
      </Seksi>

      <Seksi putih>
        <div className="grid gap-10 web:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] web:items-start web:gap-14">
          <div className="flex flex-col gap-4">
            <JudulSeksi
              judul="Agen AI yang tahu batas: manusia tetap memegang kendali"
              keterangan="Human-in-the-loop bukan tempelan. Setiap tindakan yang menyentuh status atau anggaran kampanye melewati usulan, persetujuan, dan audit."
            />
            <DaftarCentang
              isi={[
                "Alat dikelompokkan: baca data, tulis aman (draf laporan), dan usulan yang butuh persetujuan",
                "Jejak langkah agen — alat, argumen, dan hasil — dapat dibuka di setiap jawaban",
                "Usulan menyebut alasan, risiko, dan efek konkret sebelum Anda memutuskan",
                "Log audit mencatat usulan dibuat, disetujui, ditolak, atau gagal dijalankan",
              ]}
            />
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button asChild>
                <Link href="/daftar">Coba gratis</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/masuk">Masuk ke akun demo</Link>
              </Button>
            </div>
          </div>

          <ol className="flex flex-col gap-4 rounded-[14px] border bg-background p-5 web:p-7">
            {ALUR.map(({ Ikon, judul, isi }, i) => (
              <li key={judul} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                >
                  <Ikon className="size-5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="flex items-center gap-2 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Tahap {i + 1}
                    <CheckCircle2 aria-hidden="true" className="size-3.5 text-primary" />
                  </p>
                  <h3 className="text-[17px] leading-6 font-semibold">{judul}</h3>
                  <p className="text-[15px] leading-[25px] text-muted-foreground">{isi}</p>
                </div>
              </li>
            ))}
            <li className="flex items-start gap-2.5 rounded-xl border border-dashed px-4 py-3 text-[13px] leading-5 text-muted-foreground">
              <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              Semua usulan dan keputusan tersimpan di panel Agen AI serta halaman detail kampanye terkait.
            </li>
          </ol>
        </div>
      </Seksi>

      <Seksi>
        <TanyaJawab judul="Pertanyaan sebelum mulai" isi={PERTANYAAN} />
      </Seksi>

      <section className="bg-band text-band-foreground [--ring:#ffffff]">
        <div className={cn(WADAH, "flex flex-col items-start justify-between gap-6 py-12 web:flex-row web:items-center web:py-14")}>
          <div className="flex max-w-[640px] flex-col gap-2">
            <JudulUtama>Siap melihat di mana anggaran iklan Anda bekerja?</JudulUtama>
            <p className="text-[17px] leading-[27px] text-band-redup">
              Daftar gratis, verifikasi email, dan hubungkan akun iklan pertama Anda dalam beberapa menit.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild size="lg" className="border-white bg-white text-[#0b3b2e] hover:bg-white/90">
              <Link href="/daftar">Daftar gratis</Link>
            </Button>
            <Button asChild size="lg" className="border-band-redup bg-transparent text-white hover:bg-white/12">
              <Link href="/harga">Lihat harga</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
