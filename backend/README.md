# Cuapi API

Dari `backend`, jalankan `npm ci` lalu `npm run dev`. Perintah ini mengompilasi TypeScript dan memulai NestJS. Jalankan ulang setelah perubahan kode. `npm run build` menghasilkan `dist`, `npm start` menjalankan hasil build, dan `npm test` menjalankan pengujian API di port acak dengan SQLite dalam memori serta layanan eksternal dimatikan.

## Penyimpanan dan keamanan

Skema Drizzle ada di `src/db/schema.ts`. `src/db/migrate.ts` membuat tabel saat startup. Lokasi standar `data/cuapi.db` relatif terhadap folder backend. `SEED_DEMO=true` mengisi database kosong; `npm run seed` melewati basis data yang sudah memiliki tenant. Gunakan volume persisten untuk SQLite dan cadangkan sebelum migrasi.

Untuk produksi, gunakan `NODE_ENV=production`, `SEED_DEMO=false`, basis data terpisah tanpa akun demo, HTTPS, origin CORS yang spesifik, serta `JWT_SECRET` dan `TOKEN_ENCRYPTION_KEY` acak yang berbeda. Simpan kunci enkripsi secara persisten. Mengubahnya tanpa migrasi membuat token lama tidak dapat dibaca. Bila kunci enkripsi kosong saat demo, kunci diturunkan dari `JWT_SECRET`. Untuk kontainer, sesuaikan `HOST` dengan jaringan deployment.

## Aktivasi layanan

Gunakan `backend/.env` dan `frontend/.env`. Jangan memasukkan kredensial pribadi ke akun demo bersama. Untuk setiap rahasia server baru (`JWT_SECRET`, `TOKEN_ENCRYPTION_KEY`), buat nilai terpisah dengan `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Pertahankan nilai yang sudah dipakai. Mulai ulang API dan web setelah konfigurasi berubah, dan bangun ulang web produksi.

1. **Login Google.** Di Google Cloud, siapkan Google Auth Platform, atur audiens dan pengguna uji bila masih dalam pengujian. Buat OAuth Client ID tipe **Web application**. Daftarkan origin web persis pada **Authorized JavaScript origins**, misalnya `http://localhost:3000` dan origin HTTPS produksi, tanpa path. Masukkan ID yang sama di `GOOGLE_CLIENT_ID` (backend) dan `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (frontend). Google Identity Services memberikan ID token lewat popup. Alur ini tidak memerlukan client secret. Uji dari **Masuk**; pengguna baru mengisi nama perusahaan, lalu dapat masuk kembali ke perusahaan yang sama. Akun email yang masih pending perlu menyelesaikan OTP dahulu.
2. **SMTP.** Masukkan `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` dan `SMTP_FROM` (misalnya `Cuapi <alamat-terverifikasi@domain-anda.id>`). Gunakan `SMTP_PORT=587`, `SMTP_SECURE=false`, `SMTP_REQUIRE_TLS=true` untuk STARTTLS, atau `SMTP_PORT=465` dan `SMTP_SECURE=true` untuk TLS langsung. Gunakan kata sandi aplikasi bila penyedia mewajibkannya. Uji pendaftaran dan undangan ke alamat yang Anda kelola. Atur `FRONTEND_URL` agar tautan undangan menuju web yang benar.
3. **Google AI Studio.** Isi `TOKEN_ENCRYPTION_KEY` di server. Setiap pengguna dengan izin `agent:use` membuka **Profil → Agen AI**, memasukkan [API key](https://aistudio.google.com/apikey), memuat daftar model Flash/Pro, memilih model, lalu menyimpan. Untuk beralih model, kosongkan kolom kunci dan klik **Muat model**. API hanya mengembalikan status konfigurasi, model, dan waktu pembaruan. Penghapusan kunci di Cuapi mengaktifkan kembali mode lokal. Cabut kunci di Google AI Studio untuk menonaktifkannya di Google. Percakapan tetap dibagi dalam satu perusahaan. Gemini menerima pesan, riwayat terkait, dan hasil alat. Pastikan data boleh dibagikan dan periksa kuota proyek Anda.
4. **Xendit.** Mulai di mode uji Xendit. Buat secret key dengan akses baca dan tulis untuk **Payment Link / Invoice**, lalu isi `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN` (token verifikasi webhook dari lingkungan yang sama) dan `XENDIT_DEMO_MODE=false`. Daftarkan webhook invoice dibayar dan kedaluwarsa di `https://<domain-api>/api/webhooks/xendit`. Xendit perlu menjangkau alamat HTTPS publik. Set `FRONTEND_URL` ke origin web untuk pengalihan setelah pembayaran. Dari **Langganan → Pilih paket**, buka invoice dan lakukan pembayaran uji. Periksa **Tagihan**; tombol **Cek status pembayaran** meminta status langsung ke Xendit bila webhook belum tiba. URL pengalihan tidak mengaktifkan paket. Gunakan kunci dan token produksi hanya setelah pengujian berhasil.

`npm test` menguji pengiriman lewat SMTP lokal dengan autentikasi, memakai simulasi verifikasi identitas Google dan respons Gemini/Xendit, serta menguji API Cuapi dengan SQLite dalam memori. Pengujian ini tidak mengirim email ke luar atau memindahkan dana.

## Perilaku layanan

- **Email:** atur `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, dan `SMTP_FROM`. OTP berlaku 10 menit dengan maksimum lima percobaan. Tanpa SMTP, pengembangan menampilkan `devCode`; produksi menolak pengiriman. Kegagalan SMTP tidak mengembalikan kode.
- **Undangan:** atur `FRONTEND_URL` ke alamat web Cuapi (HTTPS untuk produksi). Undangan sekali pakai berlaku 24 jam. Tanpa SMTP di pengembangan, respons pengiriman memuat `devLink`. Setiap email hanya dapat terdaftar di satu perusahaan. Peran sistem khusus pemilik perusahaan.
- **Avatar:** pasang penyimpanan persisten privat di `AVATAR_DIR` (default `storage/avatars`). Klien memotong foto sebelum mengunggahnya sebagai `multipart/form-data` dengan field `avatar` (maksimal 2 MB). Sharp memvalidasi dan menyimpan hasil WebP 512×512. Gambar diakses lewat API terautentikasi oleh pemilik atau pengelola tim perusahaan yang sama.
- **CRM:** `crm:view` memberi akses ke prospek perusahaan, catatan, nama anggota, dan pilihan sumber iklan. Perubahan memerlukan `crm:manage` dan `crm:view`. Laporan hasil memerlukan `campaigns:view` dan `crm:view`. Jika kampanye atau anggota dihapus, prospek tetap tersimpan tanpa referensi yang dihapus. Hapus prospek juga menghapus catatannya.
- **Google:** `GOOGLE_CLIENT_ID` memvalidasi ID token Google Identity Services. Kredensial Google Ads terpisah dari login.
- **Iklan:** gunakan `ADS_MODE=live` hanya dengan akun uji yang diizinkan. Tambahkan ID akun dan token dari halaman Akun Iklan. Google Ads memerlukan developer token; isi ID pengelola jika relevan serta client ID dan secret untuk refresh token. Periksa versi API penyedia di `.env.example`. Sinkronisasi dipicu manual. Mode live dapat mengubah status kampanye sungguhan. Perubahan anggaran live hanya didukung untuk Meta. Gunakan akun berdenominasi IDR karena dashboard belum mengonversi mata uang.
- **Agen:** tanpa kunci pribadi, perencana lokal memilih alat berdasarkan aturan. Saat Gemini gagal, agen menampilkan galat tanpa mengulang tindakan. Enam alat membaca ringkasan, kampanye, diagnosis, dan akun, membuat laporan, atau menyimpan usulan. Keputusan memerlukan `agent:approve`.
- **Xendit:** tagihan dibuat per periode, tanpa penagihan berulang otomatis. Simulasi hanya tersedia di luar produksi saat kunci kosong atau mode demo aktif. Webhook memeriksa `x-callback-token`, identitas invoice serta nominal dan mata uang pembayaran.

## Kontrak HTTP

Awalan `/api`, header `Authorization: Bearer <JWT>` untuk rute privat. Galat berisi `pesan` dan kadang `code`. Tanggal filter berbentuk `YYYY-MM-DD` dengan acuan Asia/Jakarta.

| Jalur | Operasi |
| --- | --- |
| `/auth/register`, `/auth/verify-otp`, `/auth/resend-otp`, `/auth/login`, `/auth/google` | POST untuk registrasi dan sesi |
| `/auth/me`, `/profile`, `/team`, `/roles`, `/permissions` | Identitas, profil, staf, peran dan izin |
| `/invitations`, `/invitations/:id/resend`, `/invitations/:id` | Daftar, kirim, kirim ulang, batalkan undangan |
| `/invitations/preview`, `/invitations/accept` | POST token dari fragmen URL untuk melihat dan menerima undangan |
| `/profile/avatar`, `/profile/avatar/:file` | Unggah, hapus, ambil foto. Tanpa foto, klien menampilkan inisial nama. |
| `/crm/leads`, `/crm/leads/:id`, `/crm/leads/:id/events`, `/crm/campaigns` | Prospek, aktivitas, hasil per kampanye berdasarkan periode masuk prospek |
| `/accounts`, `/accounts/:id/sync`, `/accounts/sync-all` | Pengelolaan akun dan sinkronisasi |
| `/dashboard/summary`, `/campaigns`, `/campaigns/:id` | Ringkasan, filter, detail dan perubahan kampanye |
| `/agent/settings`, `/agent/models` | GET, PUT (`model`, `apiKey` opsional bila sudah tersimpan) dan DELETE pengaturan pribadi; POST daftar model dengan kunci baru atau tersimpan. |
| `/agent/tools`, `/agent/threads`, `/agent/chat`, `/agent/proposals`, `/agent/audit` | Percakapan dan audit. POST ke `/agent/proposals/:id/approve` atau `/reject` pada usulan terkait. |
| `/reports`, `/reports/:id`, `/reports/:id/export` | Pembuatan, pembacaan, penghapusan dan ekspor Markdown |
| `/billing/plans`, `/billing/subscription`, `/billing/checkout`, `/billing/simulate/:externalId`, `/billing/cancel` | Paket publik, pemakaian, invoice dan pembatalan |
| `/billing/invoices/:externalId/refresh`, `/webhooks/xendit` | POST status satu invoice dengan izin `billing:manage`, atau webhook dari Xendit dengan token verifikasi. |

Contoh permintaan dan pemeriksaan respons lengkap tersedia di [smoke.mjs](smoke.mjs).
