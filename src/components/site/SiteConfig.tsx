"use client";
import { createContext, useContext } from "react";
import type { SizeChartTable } from "@/db/schema";

type SiteConfig = { whatsapp: string; siteUrl: string; sizeChart: SizeChartTable | null };
const Ctx = createContext<SiteConfig>({ whatsapp: "", siteUrl: "", sizeChart: null });

/** Public, site-wide values client components need (quick view, product cards). */
export function SiteConfigProvider({ value, children }: { value: SiteConfig; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useSiteConfig = () => useContext(Ctx);
