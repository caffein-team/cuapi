import { ChevronRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function Kartu({ className, ...props }: React.ComponentProps<typeof Card>) {
  return <Card size="sm" className={cn("min-w-0 px-(--card-spacing)", className)} {...props} />;
}

export function JudulKartu({ judul, keterangan }: { judul: string; keterangan?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-base font-semibold tracking-tight">{judul}</h2>
      {keterangan && <p className="text-[13px] text-muted-foreground">{keterangan}</p>}
    </div>
  );
}

/** Dua kartu bersebelahan di layar lebar, bertumpuk di layar sempit. */
export function Berdampingan({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-4 lebar:flex-row lebar:gap-5", className)} {...props} />;
}

export function Peringatan({ jenis, judul, keterangan, tujuan, aksi }: {
  jenis: "rugi" | "awas";
  judul: string;
  keterangan: string;
  tujuan: string;
  aksi: string;
}) {
  return (
    <section
      className={cn(
        "flex items-center gap-3 rounded-lg border px-4 py-3",
        jenis === "rugi" ? "border-rugi-garis bg-rugi-lembut text-destructive" : "border-awas-garis bg-awas text-awas-teks",
      )}
    >
      <TriangleAlert aria-hidden="true" className="size-[18px] shrink-0" />
      <div className="min-w-0 flex-1">
        <h2 className="text-sm leading-5 font-semibold">{judul}</h2>
        <p>{keterangan}</p>
      </div>
      <Button asChild variant="outline" className="hidden lebar:inline-flex">
        <Link href={tujuan}>{aksi}</Link>
      </Button>
      <Link href={tujuan} aria-label={aksi} className="flex size-11 shrink-0 items-center justify-center rounded-lg lebar:hidden">
        <ChevronRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}

export function Memuat({ kartu = 3 }: { kartu?: number }) {
  return (
    <div role="status" className="flex flex-col gap-4 lebar:gap-5">
      <span className="sr-only">Memuat data</span>
      {Array.from({ length: kartu }, (_, i) => (
        <Kartu key={i} aria-hidden="true">
          <Skeleton className="h-6 w-48 max-w-full" />
          <Skeleton className="h-28 w-full" />
        </Kartu>
      ))}
    </div>
  );
}

export function GagalMuat({ pesan, ulangi, children }: { pesan: string; ulangi: () => void; children?: ReactNode }) {
  return (
    <Kartu role="alert" className="items-start">
      <JudulKartu judul="Data gagal dimuat" keterangan={pesan} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={ulangi}>Coba lagi</Button>
        {children}
      </div>
    </Kartu>
  );
}

export function Kosong({
  ikon,
  judul,
  keterangan,
  aksi,
  className,
}: {
  ikon?: ReactNode;
  judul: string;
  keterangan?: string;
  aksi?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2.5 rounded-[10px] border border-dashed bg-card/70 px-6 py-9 text-center", className)}>
      {ikon && (
        <span aria-hidden="true" className="inline-flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
          {ikon}
        </span>
      )}
      <h3 className="text-base leading-6 font-semibold">{judul}</h3>
      {keterangan && <p className="max-w-[460px] text-sm leading-5 text-muted-foreground">{keterangan}</p>}
      {aksi && <div className="flex flex-wrap justify-center gap-2 pt-1.5">{aksi}</div>}
    </div>
  );
}

export function MenampilkanKesalahan({ pesan, ulangi }: { pesan: string; ulangi: () => void }) {
  return <GagalMuat pesan={pesan} ulangi={ulangi} />;
}

/** Menampilkan keadaan memuat atau gagal, lalu isi halaman saat datanya siap. */
export function Isi<T>({ kueri, kartu, children }: {
  kueri: { data: T | undefined; error: Error | null; refetch: () => unknown };
  kartu?: number;
  children: (data: T) => ReactNode;
}) {
  if (kueri.data !== undefined) return children(kueri.data);
  if (kueri.error) return <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />;
  return <Memuat kartu={kartu} />;
}
