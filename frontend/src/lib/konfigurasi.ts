/** Alamat API backend NestJS. Default mengarah ke server lokal (`npm run start:dev` di folder backend). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");

/** Client ID Google Identity Services untuk tombol "Lanjutkan dengan Google". Kosong = tombol dinonaktifkan. */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export const NAMA_APLIKASI = "Cuapi";
