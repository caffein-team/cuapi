import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

export const WADAH = "mx-auto w-full max-w-[1208px] px-4 web:px-9";

export function Seksi({ children, putih, className, ...props }: React.ComponentProps<"section"> & { putih?: boolean }) {
  return (
    <section className={cn("py-12 web:py-18", putih && "bg-card", className)} {...props}>
      <div className={cn(WADAH, "flex flex-col gap-9")}>{children}</div>
    </section>
  );
}

export function JudulUtama({ children }: { children: ReactNode }) {
  return <h1 className="text-[34px] leading-10 font-bold tracking-[-0.02em] text-balance web:text-[50px] web:leading-14">{children}</h1>;
}

export function JudulSeksi({ judul, keterangan }: { judul: string; keterangan?: string }) {
  return (
    <div className="flex max-w-[680px] flex-col gap-2.5">
      <h2 className="text-[26px] leading-[34px] font-bold tracking-[-0.015em] text-balance web:text-[34px] web:leading-[42px]">{judul}</h2>
      {keterangan && <p className="text-[17px] leading-[27px] text-muted-foreground">{keterangan}</p>}
    </div>
  );
}

export function DaftarCentang({ isi, className }: { isi: string[]; className?: string }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {isi.map((teks) => (
        <li key={teks} className="flex gap-2.5">
          <Check aria-hidden="true" className={cn("mt-[3px] size-[18px] shrink-0 text-primary", className)} />
          <span>{teks}</span>
        </li>
      ))}
    </ul>
  );
}

export function Ada({ nilai }: { nilai: boolean }) {
  if (!nilai) return <span className="text-muted-foreground">Tidak ada</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Check aria-hidden="true" className="size-[18px] text-primary" />
      Ada
    </span>
  );
}

export function TanyaJawab({ judul, isi }: { judul: string; isi: [string, string][] }) {
  return (
    <div className="flex flex-col gap-6 web:flex-row web:gap-14">
      <div className="web:flex-4">
        <JudulSeksi judul={judul} />
      </div>
      <Accordion type="multiple" className="border-y web:flex-8">
        {isi.map(([tanya, jawab]) => (
          <AccordionItem key={tanya} value={tanya}>
            <AccordionTrigger>{tanya}</AccordionTrigger>
            <AccordionContent>{jawab}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
