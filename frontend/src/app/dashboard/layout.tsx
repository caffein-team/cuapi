import type { Metadata } from "next";
import { Kerangka } from "@/components/dashboard/kerangka";

export const metadata: Metadata = { robots: { index: false } };

export default function LayoutDashboard({ children }: { children: React.ReactNode }) {
  return <Kerangka>{children}</Kerangka>;
}
