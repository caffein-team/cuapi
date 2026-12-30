"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { PenyediaAuth } from "@/lib/auth";

export function Penyedia({ children }: { children: React.ReactNode }) {
  const [klien] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <QueryClientProvider client={klien}>
        <PenyediaAuth>{children}</PenyediaAuth>
        <Toaster position="top-center" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
