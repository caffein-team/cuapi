"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/bersama/logo";
import { TombolTema } from "@/components/bersama/tombol-tema";
import { Button } from "@/components/ui/button";
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from "@/components/ui/navigation-menu";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { WADAH } from "./potongan";

const menu = [["/", "Beranda"], ["/harga", "Harga"], ["/tentang", "Tentang"]];

export function KopSitus() {
  const jalur = usePathname();
  const { user } = useAuth();
  const akun = user ? [["/dashboard", "Buka dashboard"]] : [["/masuk", "Masuk"], ["/daftar", "Daftar gratis"]];
  return (
    <header className="border-b bg-background">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Langsung ke isi</a>
      <div className={cn(WADAH, "flex h-16 items-center gap-6")}>
        <Link href="/" aria-label="Cuapi, ke beranda"><Logo /></Link>
        <NavigationMenu aria-label="Menu situs" className="hidden md:flex">
          <NavigationMenuList>
            {menu.map(([href, nama]) => (
              <NavigationMenuItem key={href}>
                <NavigationMenuLink asChild active={jalur === href || jalur.startsWith(`${href}/`)}><Link href={href}>{nama}</Link></NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
        <div className="ml-auto flex items-center gap-2">
          <TombolTema />
          {akun.map(([href, nama]) => <Button asChild key={href} variant={href === "/masuk" ? "ghost" : "default"} className="hidden md:inline-flex"><Link href={href}>{nama}</Link></Button>)}
          <Sheet>
            <SheetTrigger asChild><Button size="icon" variant="ghost" className="md:hidden" aria-label="Buka menu"><Menu /></Button></SheetTrigger>
            <SheetContent aria-describedby={undefined}>
              <SheetHeader><SheetTitle>Menu Cuapi</SheetTitle></SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {[...menu, ...akun].map(([href, nama]) => (
                  <SheetClose asChild key={href}><Button asChild variant={jalur === href ? "secondary" : "ghost"} className="justify-start"><Link href={href}>{nama}</Link></Button></SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
