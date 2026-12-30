import { NextResponse, type NextRequest } from "next/server";

const KUNCI_TOKEN = "cuapi_token";
const RUTE_TAMU = ["/masuk", "/daftar", "/verifikasi"];

/**
 * Penjaga rute ringan berbasis cookie. Ini hanya untuk kenyamanan navigasi:
 * otorisasi sebenarnya tetap diperiksa backend di setiap permintaan API.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const adaToken = Boolean(request.cookies.get(KUNCI_TOKEN)?.value);
  const rutePrivat = pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  if (rutePrivat && !adaToken) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (RUTE_TAMU.includes(pathname) && adaToken) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/masuk", "/daftar", "/verifikasi"],
};
