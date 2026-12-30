import { Check, ShieldCheck, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DaftarCentang, JudulSeksi, JudulUtama, Seksi, WADAH } from "@/components/situs/potongan";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tentang",
  description: "Kenapa kami membangun Cuapi, cara kerjanya, dan siapa tim di belakangnya.",
};

const TIM = [
  { nama: "Ardiansyah Dhevashidqi Madany", peran: "Project Lead dan Backend Data", tugas: "Autentikasi multi-tenant, basis data, dan integrasi API iklan." },
  { nama: "Fauzan Adhim Muntazhar", peran: "Business Logic dan QA", tugas: "Aturan diagnosis, perhitungan laporan, dan pengujian alur." },
  { nama: "Putra Pangestu Wibisono", peran: "AI Engineer", tugas: "Runtime agen, tool calling, dan alur persetujuan manusia." },
  { nama: "Rakha Ariqah Wijaya", peran: "Frontend dan UI/UX", tugas: "Desain, dashboard, dan pengalaman pengguna." },
];

const inisial = (nama: string) =>
  nama
    .split(" ")
    .slice(0, 2)
    .map((kata) => kata[0])
    .join("");

const PLATFORM = [
  { nama: "Meta Ads", belanja: "46%", roas: "3,4x", warna: "var(--primary)" },
  { nama: "Google Ads", belanja: "31%", roas: "2,9x", warna: "var(--omzet)" },
  { nama: "TikTok Ads", belanja: "23%", roas: "2,4x", warna: "var(--iklan)" },
];

const TEKNOLOGI: [string, string][] = [
  ["Frontend", "Next.js (App Router), Tailwind CSS v4, TanStack Query, Recharts"],
  ["Backend", "NestJS, Drizzle ORM, SQLite, JWT, scrypt, AES-256-GCM"],
  ["Agen AI", "Google Gemini dengan API key dan pilihan model per pengguna, serta mode lokal tanpa kunci"],
  ["Pembayaran", "Invoice Xendit + webhook; mode simulasi untuk demo tanpa kunci"],
];

export default function Tentang() {
  return (
    <>
      <section className="bg-band text-band-foreground">
        <div className={cn(WADAH, "py-14 web:py-18")}>
          <div className="flex max-w-[860px] flex-col gap-4">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[13px] font-medium leading-5">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              Tentang Cuapi
            </span>
            <JudulUtama>Kami membangun Cuapi supaya tim iklan melihat seluruh performa, bukan tiga dashboard terpisah</JudulUtama>
            <p className="text-lg leading-7 text-band-redup">
              Cuapi adalah SaaS multi-tenant yang menyatukan metrik Meta Ads, Google Ads, dan TikTok Ads, lalu menambahkan agen AI yang
              mengusulkan tindakan — dengan manusia tetap memegang keputusan akhir.
            </p>
          </div>
        </div>
      </section>

      <Seksi>
        <div className="flex flex-col gap-8 web:flex-row web:items-center web:gap-14">
          <div className="flex min-w-0 flex-col gap-4 text-muted-foreground web:flex-1 [&_h2]:text-foreground">
            <JudulSeksi judul="Tiga platform, tiga laporan, satu pertanyaan yang sama" />
            <p>
              Tim media buying menghabiskan pagi hari dengan membuka Meta Ads Manager, Google Ads, dan TikTok Ads satu per satu. Istilahnya
              berbeda, periode laporannya berbeda, dan tidak ada yang menjawab pertanyaan sederhana: kampanye mana yang benar-benar
              menghasilkan?
            </p>
            <p>
              Cuapi menarik kampanye dan metrik harian dari setiap akun iklan, menormalkan semuanya ke satu skema, lalu menghitung metrik
              turunan seperti ROAS, CPA, CTR, dan utilisasi anggaran. Aturan diagnosis menandai kampanye yang rugi, anggaran yang tidak
              terpakai, dan peluang untuk meningkatkan belanja.
            </p>
            <p>
              Di atas data itu, agen AI membantu membaca situasi dan menyusun usulan. Namun agen tidak pernah mengubah status atau anggaran
              kampanye sendiri: setiap tindakan menunggu persetujuan pengguna yang berwenang dan tercatat di log audit.
            </p>
          </div>
          <div className="min-w-0 rounded-[14px] border bg-card p-5 text-[15px] leading-[22px] web:flex-1 web:p-6">
            <p className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">Ilustrasi ringkasan 30 hari</p>
            <p className="mt-2 text-[28px] leading-9 font-bold tracking-[-0.02em]">ROAS gabungan 3,0x</p>
            <p className="text-sm text-muted-foreground">Nilai konversi Rp128,4 jt dari belanja iklan Rp42,8 jt.</p>
            <ul className="mt-5 flex flex-col gap-4">
              {PLATFORM.map((p) => (
                <li key={p.nama} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold">{p.nama}</span>
                    <span className="text-muted-foreground">
                      {p.belanja} belanja · <span className="font-semibold text-foreground">ROAS {p.roas}</span>
                    </span>
                  </div>
                  <span className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full" style={{ width: p.belanja, background: p.warna }} />
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-start gap-2 rounded-lg bg-accent/60 px-3 py-2.5 text-sm leading-5 text-accent-foreground">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-semibold">Usulan agen: </span>jeda satu kampanye dengan ROAS 0,6x dan realokasikan 20% anggarannya ke
                kampanye dengan ROAS 4,8x.
              </span>
            </div>
            <p className="mt-3 text-[12px] text-muted-foreground">Angka ilustrasi, bukan data pelanggan.</p>
          </div>
        </div>
      </Seksi>

      <Seksi putih>
        <JudulSeksi judul="Cara Cuapi bekerja" keterangan="Prinsip yang kami pegang di setiap fitur." />
        <div className="grid gap-10 web:grid-cols-2 web:gap-12">
          <div className="flex flex-col gap-3.5">
            <h3 className="text-lg leading-[26px] font-semibold">Yang Cuapi lakukan</h3>
            <DaftarCentang
              isi={[
                "Menyatukan metrik banyak akun Meta, Google, dan TikTok Ads dalam satu dashboard",
                "Menunjukkan langkah, alat, argumen, dan hasil yang dipakai agen AI di setiap jawaban",
                "Menulis alasan dan risiko di setiap usulan sebelum tindakan dijalankan",
                "Memisahkan data setiap perusahaan dan mengatur akses tim lewat peran serta izin granular",
                "Menyusun laporan performa yang bisa diekspor ke Markdown",
              ]}
            />
          </div>
          <div className="flex flex-col gap-3.5">
            <h3 className="text-lg leading-[26px] font-semibold">Yang tidak Cuapi lakukan</h3>
            <ul className="flex flex-col gap-2.5">
              {[
                "Mengubah status atau anggaran kampanye tanpa persetujuan pengguna berwenang",
                "Menyimpan token akses iklan dalam bentuk teks biasa — token dienkripsi AES-256-GCM",
                "Menampilkan metrik live saat mode demo aktif tanpa memberi tahu bahwa itu data contoh",
                "Membagikan data satu perusahaan ke perusahaan lain di workspace yang sama",
              ].map((teks) => (
                <li key={teks} className="flex gap-2.5">
                  <X aria-hidden="true" className="mt-[3px] size-[18px] shrink-0 text-muted-foreground" />
                  <span>{teks}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Seksi>

      <Seksi>
        <JudulSeksi judul="Dibangun dengan" keterangan="Tumpukan teknologi yang membuat Cuapi berjalan sebagai SaaS utuh, bukan sekadar prototipe tampilan." />
        <dl className="grid gap-4 web:grid-cols-2">
          {TEKNOLOGI.map(([nama, isi]) => (
            <div key={nama} className="flex flex-col gap-1.5 rounded-xl border bg-card p-5">
              <dt className="text-[13px] font-semibold tracking-wide text-primary uppercase">{nama}</dt>
              <dd className="text-[15px] leading-[25px] text-foreground/90">{isi}</dd>
            </div>
          ))}
        </dl>
      </Seksi>

      <Seksi putih>
        <JudulSeksi judul="Tim" />
        <ul className="grid gap-x-12 gap-y-7 web:grid-cols-2">
          {TIM.map((t) => (
            <li key={t.nama} className="flex gap-3.5">
              <span
                aria-hidden="true"
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border bg-accent font-semibold text-primary"
              >
                {inisial(t.nama)}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <h3 className="text-[17px] font-semibold">{t.nama}</h3>
                <p className="font-medium">{t.peran}</p>
                <p className="text-muted-foreground">{t.tugas}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2.5 pt-2">
          <Button asChild>
            <Link href="/daftar">Daftar gratis</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/harga">Lihat paket</Link>
          </Button>
        </div>
      </Seksi>
    </>
  );
}
