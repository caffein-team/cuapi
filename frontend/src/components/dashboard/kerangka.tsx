"use client";

import {
  ChartNoAxesColumn,
  ChevronsUpDown,
  CircleUser,
  ContactRound,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Plug,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/bersama/logo";
import { TombolTema } from "@/components/bersama/tombol-tema";
import { AvatarAnggota } from "./avatar-anggota";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useJumlahUsulan } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { bagian } from "./navigasi-bagian";

const menu = [
  { tujuan: "/dashboard", nama: "Ringkasan", Ikon: LayoutDashboard, izin: "dashboard:view", grup: "Analisis" },
  { tujuan: "/dashboard/kampanye", nama: "Kampanye", Ikon: Megaphone, izin: "campaigns:view", grup: "Analisis" },
  { tujuan: "/dashboard/crm", nama: "CRM", Ikon: ContactRound, izin: "crm:view", grup: "Analisis" },
  { tujuan: "/dashboard/laporan", nama: "Laporan", Ikon: FileText, izin: "reports:view", grup: "Analisis" },
  { tujuan: "/dashboard/agen", nama: "Agen AI", Ikon: Sparkles, izin: "agent:use", grup: "Analisis" },
  { tujuan: "/dashboard/akun", nama: "Akun Iklan", Ikon: Plug, izin: "accounts:view", grup: "Pengaturan" },
  { tujuan: "/dashboard/tim", nama: "Tim", Ikon: Users, izin: "team:manage", grup: "Pengaturan" },
  { tujuan: "/dashboard/langganan", nama: "Langganan", Ikon: CreditCard, izin: "billing:manage", grup: "Pengaturan" },
];

function Navigasi({ aktif }: { aktif: string }) {
  const { user, tenant, boleh, keluar } = useAuth();
  const { isMobile, setOpenMobile } = useSidebar();
  const jumlah = useJumlahUsulan();
  const tutup = () => setOpenMobile(false);
  if (!user) return null;
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Beranda Cuapi">
              <Link href="/" aria-label="Cuapi, ke beranda" onClick={tutup}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <ChartNoAxesColumn />
                </span>
                <span className="grid min-w-0 leading-tight">
                  <span className="font-semibold">Cuapi</span>
                  <span className="truncate text-xs text-muted-foreground">{tenant?.name}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {["Analisis", "Pengaturan"].map((grup) => {
          const daftar = menu.filter((item) => item.grup === grup && boleh(item.izin));
          if (!daftar.length) return null;
          return (
            <SidebarGroup key={grup}>
              <SidebarGroupLabel>{grup}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {daftar.map(({ tujuan, nama, Ikon }) => (
                    <SidebarMenuItem key={tujuan}>
                      <SidebarMenuButton asChild isActive={tujuan === aktif} tooltip={nama}>
                        <Link href={tujuan} onClick={tutup} aria-current={tujuan === aktif ? "page" : undefined}>
                          <Ikon />
                          <span>{nama}</span>
                        </Link>
                      </SidebarMenuButton>
                      {tujuan === "/dashboard/agen" && jumlah > 0 && (
                        <SidebarMenuBadge className="bg-accent text-accent-foreground">
                          {jumlah}
                          <span className="sr-only"> usulan menunggu</span>
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  tooltip="Menu akun"
                  aria-label={`Menu akun ${user.name}`}
                  isActive={aktif === "/dashboard/profil"}
                >
                  <AvatarAnggota anggota={user} />
                  <span className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate font-medium">{user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.roleName}</span>
                  </span>
                  <ChevronsUpDown />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" sideOffset={4} className="w-56">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profil" onClick={tutup}>
                    <CircleUser />
                    Profil
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    tutup();
                    keluar();
                  }}
                >
                  <LogOut />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function Kerangka({ children, buka }: { children: ReactNode; buka: boolean }) {
  const jalur = usePathname();
  const { user, siap, galat, muatUlangSesi, boleh } = useAuth();
  if (!siap || !user)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center text-sm">
        <Logo />
        {!siap ? (
          <p role="status" className="flex items-center gap-2">
            <RefreshCw className="size-4 animate-spin" />
            Memeriksa sesi…
          </p>
        ) : galat ? (
          <>
            <p role="alert">{galat}</p>
            <Button onClick={muatUlangSesi}>Coba lagi</Button>
          </>
        ) : (
          <Button asChild>
            <Link href="/masuk">Masuk</Link>
          </Button>
        )}
      </main>
    );
  const induk = Object.values(bagian).find((daftar) => daftar.some(([path]) => path === jalur));
  const root = induk?.[0][0] ?? jalur;
  const halaman =
    root === "/dashboard/profil"
      ? { tujuan: root, nama: "Profil" }
      : menu.find(({ tujuan }) => root === tujuan || (tujuan !== "/dashboard" && root.startsWith(tujuan + "/")));
  const label =
    induk?.find(([path]) => path === jalur)?.[1] ??
    bagian.analisis.find(([path]) => path === `/dashboard/${jalur.split("/").at(-1)}`)?.[1] ??
    "Detail";
  const detail = halaman && halaman.tujuan !== jalur;
  const chat = jalur === "/dashboard/agen";
  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider defaultOpen={buka}>
        <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-card focus:p-3">
          Langsung ke isi
        </a>
        <Navigasi aktif={halaman?.tujuan ?? jalur} />
        <SidebarInset className="@container/dashboard min-w-0 text-sm [--tinggi-navbar:3.5rem]">
          <header className="flex h-(--tinggi-navbar) shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden sm:flex">
                  {boleh("dashboard:view") ? (
                    <BreadcrumbLink asChild>
                      <Link href="/dashboard">Dashboard</Link>
                    </BreadcrumbLink>
                  ) : (
                    "Dashboard"
                  )}
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:block" />
                {detail && (
                  <>
                    <BreadcrumbItem className="hidden sm:flex">
                      <BreadcrumbLink asChild>
                        <Link href={halaman.tujuan}>{halaman.nama}</Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden sm:block" />
                  </>
                )}
                <BreadcrumbItem>
                  <BreadcrumbPage>{detail ? label : (halaman?.nama ?? "Profil")}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="ml-auto flex items-center">
              <TombolTema />
            </div>
          </header>
          <div
            id="isi"
            tabIndex={-1}
            className={
              chat
                ? "min-w-0 outline-none"
                : "mx-auto flex w-full min-w-0 max-w-[1600px] flex-col gap-4 p-3 outline-none @lg/dashboard:p-5"
            }
          >
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
