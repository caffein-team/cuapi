# Cuapi

Cuapi membantu tim pemasaran membandingkan Meta Ads, Google Ads, dan TikTok Ads dalam satu dashboard. Tim dapat menelusuri biaya dan nilai konversi hingga tingkat kampanye, meninjau usulan agen AI, dan membagikan laporan kepada klien.

## Fitur utama

- Perusahaan memiliki ruang kerja terpisah. Pendaftar menjadi Admin Perusahaan lewat verifikasi OTP atau Google. Admin mengundang anggota melalui email dan memilih peran. Anggota dapat memotong dan menyimpan foto profil.
- CRM menghubungkan prospek dengan kampanye iklan, penanggung jawab, catatan kontak, jadwal tindak lanjut, dan nilai penjualan. Tahap berkualitas dan berhasil mengikuti [konsep prospek Google Ads](https://support.google.com/google-ads/answer/11459091?hl=en).
- Banyak akun per platform, sinkronisasi manual, filter periode, tren harian, ROAS, CPA, CTR, serta diagnosis kampanye. ROAS gabungan dihitung dari total nilai konversi dibagi total belanja. ROAS tidak memperhitungkan margin produk.
- Agen dapat memilih alat, membaca data, menyusun laporan, dan mengajukan perubahan status atau anggaran. Persetujuan manusia diperlukan sebelum eksekusi usulan. Jejak alat dan log keputusan tersedia di dashboard.
- Laporan dapat diekspor ke Markdown. Paket Gratis, Profesional, dan Enterprise menggunakan periode bulanan atau tahunan dan invoice Xendit. Batas fitur masih berupa rancangan.

## Teknologi dan prasyarat

[Frontend](frontend/README.md): Next.js 16 App Router, React, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide, TanStack Query, TanStack React Table dan Recharts. [Backend](backend/README.md): NestJS, Drizzle ORM, SQLite melalui better-sqlite3, JWT dan Nodemailer.

Gunakan Node.js 24 LTS dan npm. Sediakan port 3000 dan 4000 serta direktori yang dapat ditulis untuk SQLite. Bila tidak ada biner better-sqlite3 untuk sistem Anda, instal Python dan toolchain C++ untuk node-gyp.

## Menjalankan demo lokal

Jalankan dua terminal dari akar repositori. Demo lokal dapat dijalankan tanpa akun layanan eksternal.

**Terminal 1 — API**

```sh
cd backend
npm ci
npm run dev
```

**Terminal 2 — web**

```sh
cd frontend
npm ci
npm run dev
```

Buka [halaman masuk](http://localhost:3000/masuk). Cek koneksi API di [daftar paket](http://localhost:4000/api/billing/plans). SQLite dan data demo dibuat otomatis saat basis data kosong. Untuk menguji kode, jalankan `npm test` di backend serta `npm run lint` dan `npm run build` di frontend.

## Akun demo

Kata sandi ketiganya: `DemoCuapi2026!`. Gunakan hanya pada instalasi demo dengan data sintetis.

| Email | Peran | Contoh akses |
| --- | --- | --- |
| `admin@cuapi.id` | Admin Perusahaan | Semua fitur termasuk tim dan langganan |
| `staff@cuapi.id` | Media Buyer | Kelola kampanye dan ajukan usulan |
| `analis@cuapi.id` | Performance Analyst | Analisis serta setujui atau tolak usulan |

## Contoh penggunaan

1. Masuk sebagai admin lalu buka **Ringkasan**. Bandingkan tiga platform selama 30 hari dan buka detail kampanye.
2. Untuk memakai Gemini, gunakan akun pribadi dan buka **Profil → Agen AI**. Masukkan [API key Google AI Studio](https://aistudio.google.com/apikey), klik **Muat model**, pilih model, lalu simpan. Tanpa kunci, tersedia mode lokal. Di **Agen AI**, kirim “Kampanye mana yang rugi dan sebaiknya dijeda?” Buka **Lihat langkah agen** untuk memeriksa hasilnya.
3. Periksa alasan dan dampak di **Usulan**. Setujui satu usulan, tolak yang lain, lalu periksa riwayat dan status kampanye. Mode demo hanya mengubah SQLite lokal.
4. Minta “Buat laporan performa 30 hari terakhir”. Buka **Laporan** dan unduh Markdown.
5. Untuk mencoba perusahaan baru, keluar dan daftar. Jika SMTP kosong pada mode pengembangan, salin OTP dari panel verifikasi. Tambahkan akun contoh di **Akun Iklan**, lalu sinkronkan. Gunakan data fiktif selama demo.
6. Buka **Tim → Undang anggota**, isi email yang belum terdaftar dan pilih peran. Tanpa SMTP, salin tautan lokal ke browser lain. Anggota mengisi nama serta kata sandinya sendiri. **Tim → Undangan** menyediakan kirim ulang dan pembatalan. Tautan berlaku sekali selama 24 jam.
7. Buka **CRM → Prospek**, catat kontak, kampanye asal, penanggung jawab dan jadwal. Klik nama prospek di **Tindak lanjut** untuk mencatat hasil percakapan. Pilih **Berhasil** dan isi penjualan dalam rupiah jika transaksi terjadi. **Hasil per kampanye** menghitung biaya per prospek, tingkat konversi dan ROAS dari prospek yang masuk dalam periode terpilih. Kontak dimasukkan manual. Cuapi belum menarik formulir atau mengirim konversi CRM ke platform iklan.

## Variabel lingkungan

Jika berkas belum ada, salin [backend/.env.example](backend/.env.example) ke `backend/.env` dan [frontend/.env.example](frontend/.env.example) ke `frontend/.env`. Ganti nilai contoh sebelum menyimpan data penting. Mulai ulang kedua layanan setelah mengubah konfigurasi. Untuk produksi, bangun ulang frontend setelah mengubah `NEXT_PUBLIC_*`. Lihat [panduan aktivasi layanan](backend/README.md#aktivasi-layanan).

| Variabel | Kegunaan |
| --- | --- |
| `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | URL API dan ID klien Google di browser |
| `HOST`, `PORT`, `CORS_ORIGIN`, `FRONTEND_URL` | Alamat API, origin web yang diizinkan, dan URL kembali setelah pembayaran |
| `DATABASE_PATH`, `SEED_DEMO` | Lokasi SQLite dan pembuatan data contoh |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `TOKEN_ENCRYPTION_KEY` | Tanda tangan sesi, durasi, dan enkripsi token iklan serta API key Gemini |
| `SMTP_*`, `GOOGLE_CLIENT_ID` | Pengiriman OTP, undangan tim dan validasi identitas Google |
| `AVATAR_DIR` | Folder persisten privat di backend untuk WebP 512×512, bawaan `storage/avatars` |
| `ADS_MODE`, `META_API_VERSION`, `GOOGLE_ADS_*`, `TIKTOK_API_BASE` | Mode `demo` atau `live` dan konfigurasi penyedia |
| `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN`, `XENDIT_DEMO_MODE` | Invoice, autentikasi webhook, dan simulasi |
| `PLAN_ENFORCEMENT=false` | Penanda untuk pengembangan berikutnya. Kuota belum diterapkan. |

## Lisensi dan penghargaan

Tim Cuapi belum menetapkan lisensi distribusi kode. Pustaka pihak ketiga mengikuti lisensi masing-masing. Terima kasih kepada komunitas Next.js, NestJS, Drizzle, SQLite, shadcn/ui, TanStack, Lucide dan Recharts. Data demo dibuat secara sintetis.
