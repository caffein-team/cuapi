import { ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ terang = false }: { terang?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl leading-7 font-bold">
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-lg",
          terang ? "bg-white text-[#0b3b2e]" : "bg-primary text-primary-foreground",
        )}
      >
        <ChartNoAxesColumn className="size-[18px]" />
      </span>
      Cuapi
    </span>
  );
}
