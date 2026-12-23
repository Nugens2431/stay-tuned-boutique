import { NextResponse, type NextRequest } from "next/server";
import { CURRENCIES } from "@/lib/currency";

const HALF_DAY = 60 * 60 * 12;

/** INR → other currency rates, refreshed every 12 hours; plus the visitor's country when Cloudflare provides it. */
async function fetchRates(): Promise<Record<string, number> | null> {
  const sources = [
    async () => {
      const r = await fetch("https://open.er-api.com/v6/latest/INR", { next: { revalidate: HALF_DAY } });
      const j = (await r.json()) as { result?: string; rates?: Record<string, number> };
      return j.result === "success" ? j.rates ?? null : null;
    },
    async () => {
      const r = await fetch("https://api.frankfurter.app/latest?from=INR", { next: { revalidate: HALF_DAY } });
      const j = (await r.json()) as { rates?: Record<string, number> };
      return j.rates ?? null;
    },
  ];
  for (const s of sources) {
    try { const rates = await s(); if (rates && rates.USD) return rates; } catch { /* try the next source */ }
  }
  return null;
}

export async function GET(req: NextRequest) {
  const all = await fetchRates();
  const rates = all ? Object.fromEntries(CURRENCIES.filter((c) => c !== "INR" && all[c]).map((c) => [c, all[c]])) : null;
  const country = req.headers.get("cf-ipcountry");
  return NextResponse.json(
    { base: "INR", rates, country: country && /^[A-Z]{2}$/.test(country) ? country : null },
    { headers: { "Cache-Control": "private, max-age=3600" } },
  );
}
