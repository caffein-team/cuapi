"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Ikon dan teks dipilih lewat CSS, jadi tidak berkedip saat halaman pertama dimuat. */
export function TombolTema({ ringkas = false }: { ringkas?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const teks = ringkas ? "sr-only" : "sr-only lebar:not-sr-only";
  return (
    <Button
      type="button"
      variant="outline"
      className={cn("w-11 px-0", !ringkas && "lebar:w-auto lebar:px-4")}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
      <span className="contents dark:hidden">
        <span className={teks}>Mode gelap</span>
      </span>
      <span className="hidden dark:contents">
        <span className={teks}>Mode terang</span>
      </span>
    </Button>
  );
}
