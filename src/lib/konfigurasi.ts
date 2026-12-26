/** Clerk hanya dipasang kalau kuncinya ada, supaya tim bisa menjalankan UI tanpa akun Clerk. */
export const adaClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/** Kosong berarti aplikasi memakai data contoh dari `lib/api/tiruan.ts`. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
