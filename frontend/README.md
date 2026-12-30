# Cuapi Web

Dari `frontend`, jalankan `npm ci` lalu `npm run dev`. Buka http://localhost:3000. Jalankan [API](../backend/README.md) untuk autentikasi dan data dashboard. Akun demo tercantum di [panduan utama](../README.md).

## Konfigurasi dan pengujian

Gunakan `.env` (contoh di `.env.example`) untuk mengganti alamat API (`NEXT_PUBLIC_API_URL`, termasuk `/api`) atau mengaktifkan Google (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`). Jika ada, `.env.local` lebih diutamakan. Daftarkan origin web pada klien OAuth Google dan samakan ID dengan `GOOGLE_CLIENT_ID` di API. Semua variabel `NEXT_PUBLIC_*` masuk ke kode browser saat build. Pengguna mengatur Gemini di **Profil → Agen AI**. Simpan rahasia layanan hanya di backend.

- `npm run lint`: ESLint.
- `npx tsc --noEmit`: pemeriksaan tipe.
- `npm run build` lalu `npm start`: build dan jalankan versi produksi. Bangun ulang setelah mengganti variabel publik.

## Peta kode

- `src/app/(situs)`: beranda, harga, dan tentang. `src/components/auth`: masuk, pendaftaran, dan verifikasi OTP.
- `src/app/dashboard` dan `src/components/dashboard`: ringkasan, akun, kampanye, agen, laporan, tim, langganan, dan profil.
- Setiap halaman menampilkan paling banyak satu tabel. `navigasi-bagian.tsx` menghubungkan halaman terkait. Ringkasan memisahkan performa, riwayat, temuan, dan kampanye teratas. Parameter URL `periode`, `platform`, dan `kampanye` mempertahankan filter saat berpindah bagian. Di detail laporan, `bagian` memilih satu bagian dan ekspor tetap berisi seluruh laporan.
- `src/lib/api/klien.ts`, `hooks.ts`, dan `src/lib/tipe.ts`: permintaan HTTP, cache TanStack Query, dan kontrak respons.
- `src/lib/auth.tsx` menyimpan JWT di localStorage dan cookie yang dapat dibaca JavaScript. `src/proxy.ts` memeriksa keberadaan cookie untuk navigasi. Backend memvalidasi JWT dan izin setiap permintaan. Untuk produksi, pertimbangkan sesi berbasis cookie HttpOnly dengan perlindungan CSRF.
- `src/app/globals.css`: warna tema terang/gelap dan varian lebar layar.
- `src/components/bersama/tabel.tsx`: `DataTable` berbasis TanStack React Table v9 dan shadcn/ui. `nilai` menyediakan nilai mentah untuk pengurutan dan pencarian, `isi` mengatur tampilan, dan `lebarMinimum` menentukan kolom yang tampil otomatis. Pencarian, filter, dan paginasi berlaku pada data yang dimuat dari API. Pilihan bertahan antarhalaman dan direset saat filter berubah. Hapus massal hanya tersedia jika halaman menyediakan `hapus`; API memeriksa izin setiap ID.
