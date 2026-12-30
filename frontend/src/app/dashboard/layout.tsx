import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Kerangka } from "@/components/dashboard/kerangka";

export const metadata: Metadata = { robots: { index: false } };

export default async function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const buka = (await cookies()).get("sidebar_state")?.value !== "false";
  return <Kerangka buka={buka}>{children}</Kerangka>;
}
