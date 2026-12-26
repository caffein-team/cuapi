import { KakiSitus } from "@/components/situs/kaki";
import { KopSitus } from "@/components/situs/kop";

export default function LayoutSitus({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col leading-[25px]">
      <KopSitus />
      <main id="isi" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <KakiSitus />
    </div>
  );
}
