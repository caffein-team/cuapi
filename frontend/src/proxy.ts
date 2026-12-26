import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { adaClerk } from "@/lib/konfigurasi";

const perluLogin = createRouteMatcher(["/dashboard(.*)"]);

/** Hanya menjaga halaman. Backend tetap wajib memeriksa token di setiap request API. */
export default adaClerk
  ? clerkMiddleware(
      async (auth, request) => {
        if (perluLogin(request)) await auth.protect();
      },
      { signInUrl: "/masuk", signUpUrl: "/daftar" },
    )
  : () => NextResponse.next();

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"],
};
