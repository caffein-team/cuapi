# Cuapi Frontend

Tampilan web Cuapi: homepage, harga, tentang, dan dashboard laba untuk penjual di Shopee, Tokopedia, dan TikTok Shop.

Dibuat dengan Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide, TanStack Query, TanStack Table, Recharts, dan Clerk.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tanpa pengaturan apa pun, aplikasi memakai data contoh dan login nonaktif.

## Variabel lingkungan

Buat berkas `.env.local` di folder ini.

| Nama | Isi | Kalau kosong |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Alamat backend Express, misalnya `http://localhost:4000/api` | Memakai data contoh |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Publishable key dari dashboard Clerk | Login nonaktif, dashboard terbuka |
| `CLERK_SECRET_KEY` | Secret key dari dashboard Clerk | Wajib kalau publishable key diisi |

Jalankan ulang `npm run dev` setelah mengubahnya. Jangan commit `.env.local`.

## Susunan folder

| Folder | Isi |
|---|---|
| `src/app/(situs)` | Homepage, harga, tentang |
| `src/app/dashboard` | Halaman dashboard |
| `src/app/masuk`, `src/app/daftar` | Halaman Clerk |
| `src/components/ui` | Komponen shadcn/ui yang sudah disesuaikan |
| `src/components/bersama` | Komponen yang dipakai situs dan dashboard |
| `src/lib/tipe.ts` | Bentuk data antara frontend dan backend |
| `src/lib/api/klien.ts` | Semua pemanggilan API |
| `src/lib/api/contoh.ts`, `tiruan.ts` | Data contoh dan backend tiruan |
| `src/proxy.ts` | Penjaga halaman `/dashboard` lewat Clerk |

Warna dan tema ada di `src/app/globals.css`. Dashboard memakai varian `lebar:` dan `luas:` yang mengikuti lebar wadahnya. Halaman publik memakai varian `web:` yang mengikuti lebar layar.

## Endpoint yang dibutuhkan

Bentuk JSON-nya ada di `src/lib/tipe.ts`. Nilai uang memakai rupiah utuh. Kalau gagal, balas status 4xx atau 5xx dengan `{ "pesan": "..." }`. Setiap request membawa header `Authorization: Bearer <token Clerk>` dan backend wajib memeriksanya.

| Metode | Jalur | Isi request | Balasan |
|---|---|---|---|
| GET | `/ringkasan` | | `Ringkasan` |
| GET | `/iklan` | | `PerformaIklan` |
| GET | `/produk/:id` | | `DetailProduk` |
| PUT | `/produk/:id/hpp` | `{ hpp }` | `DataImpor` |
| GET | `/agen` | | `DataAgen` |
| POST | `/agen/pesan` | `{ pesan }` | `JawabanAgen` |
| POST | `/usulan/:id/keputusan` | `{ keputusan }` | `DataAgen` |
| GET | `/integrasi` | | `DataIntegrasi` |
| POST | `/integrasi/:platform` | | `DataIntegrasi` |
| POST | `/integrasi/:platform/sinkron` | | `DataIntegrasi` |
| DELETE | `/integrasi/:platform` | | `DataIntegrasi` |
| POST | `/kampanye` | `KampanyeBaru` | `DataIntegrasi` |
| POST | `/kampanye/:id/hentikan` | | `DataIntegrasi` |
| GET | `/laporan` | | `DataImpor` |
| POST | `/laporan` | FormData `berkas`, `marketplace` | `DataImpor` |
| GET | `/profil` | | `DataProfil` |
| PUT | `/profil` | `Profil` | `DataProfil` |
