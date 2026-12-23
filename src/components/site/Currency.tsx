"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CURRENCIES, CURRENCY_LABEL, currencyForCountry, currencyForTimeZone, formatMoney, type Currency } from "@/lib/currency";

type Ctx = { currency: Currency; rate: number; setCurrency: (c: Currency) => void; ready: boolean };
const CurrencyCtx = createContext<Ctx>({ currency: "INR", rate: 1, setCurrency: () => {}, ready: false });

const KEY = "stb-currency";
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/** Server renders INR; after load, overseas visitors see approximate prices in their own currency. */
export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [currency, setCur] = useState<Currency>("INR");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/rates").then((r) => r.json()).then((d: { rates: Record<string, number> | null; country: string | null }) => {
      if (!alive) return;
      setRates(d.rates);
      const saved = read(KEY) as Currency | null;
      const guess = currencyForCountry(d.country) ?? currencyForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      const pick = saved && (CURRENCIES as readonly string[]).includes(saved) ? saved : guess;
      setCur(pick === "INR" || d.rates?.[pick] ? pick : "INR");
    }).catch(() => {}).finally(() => alive && setReady(true));
    return () => { alive = false; };
  }, []);

  const setCurrency = useCallback((c: Currency) => { setCur(c); write(KEY, c); }, []);
  const rate = currency === "INR" ? 1 : rates?.[currency] ?? 0;
  return <CurrencyCtx.Provider value={{ currency: rate ? currency : "INR", rate: rate || 1, setCurrency, ready }}>{children}</CurrencyCtx.Provider>;
}

export function useMoney() {
  const { currency, rate } = useContext(CurrencyCtx);
  const fmt = useCallback((paise: number) => formatMoney(paise, currency, rate), [currency, rate]);
  return { fmt, currency, isInr: currency === "INR", inr: (paise: number) => formatMoney(paise, "INR", 1) };
}

/** A price in the visitor's currency. Overseas amounts are approximate; the exact INR price is in the tooltip. */
export function Price({ paise, className }: { paise: number; className?: string }) {
  const { fmt, isInr, inr } = useMoney();
  return isInr ? <span className={className}>{inr(paise)}</span> : <span className={className} title={`${inr(paise)} — charged in INR`}>≈ {fmt(paise)}</span>;
}

export function CurrencySelect({ className }: { className?: string }) {
  const { currency, setCurrency, ready } = useContext(CurrencyCtx);
  return (
    <label className={className}>
      <span className="sr-only">Currency</span>
      <select value={currency} disabled={!ready} onChange={(e) => setCurrency(e.target.value as Currency)}
        className="cursor-pointer rounded-none border border-current/30 bg-transparent px-2 py-1 text-[11px] uppercase tracking-[0.14em] [&>option]:text-ink">
        {CURRENCIES.map((c) => <option key={c} value={c}>{CURRENCY_LABEL[c]}</option>)}
      </select>
    </label>
  );
}

/** Shown at checkout for overseas visitors: what Razorpay will actually charge. */
export function ChargedInInr({ paise }: { paise: number }) {
  const { isInr, fmt, inr } = useMoney();
  if (isInr) return null;
  return <p className="mt-2 text-xs text-muted">You’ll be charged <b className="font-medium text-deep">{inr(paise)}</b> (about {fmt(paise)}). Your card provider converts it at their rate.</p>;
}
