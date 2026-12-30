import type { ReactNode } from "react";
import { KopSitus } from "@/components/situs/kop";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export function BingkaiAuth({ judul, keterangan, children, catatan }: {
  judul: string;
  keterangan: string;
  children: ReactNode;
  catatan?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      <KopSitus />
      <main id="isi" className="flex flex-1 items-center justify-center px-4 py-8">
        <Card className="w-full max-w-md [--card-spacing:--spacing(6)]">
          <CardHeader>
            <CardTitle><h1 className="text-xl font-semibold tracking-tight">{judul}</h1></CardTitle>
            <CardDescription>{keterangan}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">{children}</CardContent>
          {catatan && <CardFooter className="justify-center text-center text-sm text-muted-foreground"><div>{catatan}</div></CardFooter>}
        </Card>
      </main>
    </div>
  );
}

export function Pemisah({ teks = "atau" }: { teks?: string }) {
  return <div className="flex items-center gap-3 text-xs text-muted-foreground"><Separator className="flex-1" />{teks}<Separator className="flex-1" /></div>;
}

export function KotakGalat({ pesan, className }: { pesan: string; className?: string }) {
  return <p role="alert" className={cn("text-sm text-destructive", className)}>{pesan}</p>;
}
