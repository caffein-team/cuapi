import { rupiahLaba } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NilaiLaba({ nilai, className }: { nilai: number; className?: string }) {
  return (
    <span className={cn("font-medium whitespace-nowrap", nilai < 0 ? "text-destructive" : "text-primary", className)}>
      {rupiahLaba(nilai)}
    </span>
  );
}
