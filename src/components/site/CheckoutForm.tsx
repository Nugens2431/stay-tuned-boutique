"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useCart } from "./CartProvider";
import { INDIAN_STATES, SHIP_COUNTRIES } from "@/lib/site";
import { formatINR } from "@/lib/utils";
import type { CartLine } from "@/lib/cart-types";
import { ChargedInInr } from "@/components/site/Currency";

type Quote = { subtotal: number; shipping: number; discount: number; total: number };
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void } } }

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true); s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function CheckoutForm() {
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [country, setCountry] = useState<string>("India");
  const india = country === "India";

  const payload: CartLine[] = lines.map(({ productId, size, options, measurements, note, quantity }) => ({ productId, size, options, measurements, note, quantity }));
  const payloadKey = JSON.stringify(payload);

  useEffect(() => {
    if (!ready || !lines.length) return;
    let alive = true;
    fetch("/api/cart/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: `{"lines":${payloadKey}}` })
      .then(async (r) => { const d = await r.json(); if (!alive) return; if (!r.ok) setError(d.error); else { setQuote(d); setError(""); } })
      .catch(() => alive && setError("Couldn’t load your totals. Please refresh."));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, payloadKey]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const g = (k: string) => (f.get(k)?.toString() ?? "").trim();
    try {
      const res = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: payload,
          customer: { name: g("name"), phone: g("phone"), email: g("email") },
          address: { line1: g("line1"), line2: g("line2") || undefined, city: g("city"), state: g("state"), pincode: g("pincode"), country },
          notes: g("notes") || undefined, marketingOptIn: f.get("optin") === "on",
        }),
      });
      // A proxy (Cloudflare) can answer with an HTML error page — never show raw JSON parse errors to customers.
      const data = await res.json().catch(() => ({ error: `We couldn’t start the payment. Please try again, or order on WhatsApp. (ref HTTP-${res.status})` }));
      if (!res.ok) throw new Error(data.error);
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Payment window failed to load. Check your connection and try again.");

      const rzp = new window.Razorpay({
        key: data.keyId, amount: data.amount, currency: "INR", order_id: data.razorpayOrderId,
        name: "Stay Tuned Boutique", description: `Order ${data.orderNumber}`, image: `${window.location.origin}/brand/emblem.jpg`,
        prefill: data.prefill, theme: { color: "#06464E" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: data.orderId, ...r }) });
          clear();
          router.push(`/order/${data.orderId}${v.ok ? "" : "?verify=pending"}`);
        },
      });
      rzp.on("payment.failed", () => { setError("Payment failed. No money was taken — please try again or use another method."); setBusy(false); });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  if (ready && !lines.length) return (
    <div className="py-24 text-center">
      <p className="font-serif text-3xl text-deep">Your bag is empty</p>
      <Link href="/shop" className="btn-primary mt-8">Continue shopping</Link>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
      <div className="space-y-10">
        <section>
          <h2 className="text-3xl">Contact</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="label">Full name</span><input name="name" required autoComplete="name" className="field" /></label>
            <label><span className="label">Mobile number</span><input name="phone" required inputMode="tel" autoComplete="tel" placeholder={india ? "10-digit mobile" : "With country code, e.g. +65"} className="field" /></label>
            <label><span className="label">Email</span><input name="email" type="email" required autoComplete="email" className="field" /></label>
          </div>
        </section>
        <section>
          <h2 className="text-3xl">Shipping address</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="label">Country</span>
              <select name="country" value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" className="field">
                {SHIP_COUNTRIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              {!india && <span className="mt-1.5 block text-xs text-muted">We ship worldwide. Delivery outside India can take longer than 3–5 days.</span>}
            </label>
            <label className="sm:col-span-2"><span className="label">Address</span><input name="line1" required autoComplete="address-line1" placeholder="House no, street, area" className="field" /></label>
            <label className="sm:col-span-2"><span className="label">Landmark (optional)</span><input name="line2" autoComplete="address-line2" className="field" /></label>
            <label><span className="label">City</span><input name="city" required autoComplete="address-level2" className="field" /></label>
            {india ? (
              <label key="pin"><span className="label">PIN code</span><input name="pincode" required inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="postal-code" className="field" /></label>
            ) : (
              <label key="postal"><span className="label">Postal code</span><input name="pincode" required maxLength={12} autoComplete="postal-code" className="field" /></label>
            )}
            {india ? (
              <label key="state" className="sm:col-span-2"><span className="label">State</span>
                <select name="state" required defaultValue="" autoComplete="address-level1" className="field">
                  <option value="" disabled>Select state</option>
                  {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            ) : (
              <label key="region" className="sm:col-span-2"><span className="label">State / region (optional)</span><input name="state" autoComplete="address-level1" className="field" /></label>
            )}
            <label className="sm:col-span-2"><span className="label">Order notes (optional)</span><textarea name="notes" rows={3} maxLength={500} placeholder="Occasion date, delivery instructions…" className="field" /></label>
            <label className="flex items-center gap-3 text-sm text-muted sm:col-span-2"><input type="checkbox" name="optin" className="h-4 w-4 accent-deep" /> Send me new arrivals and offers on WhatsApp / email</label>
          </div>
        </section>
      </div>

      <aside className="h-fit border border-line bg-white p-6 lg:sticky lg:top-28 lg:p-8">
        <h2 className="text-3xl">Order summary</h2>
        <ul className="mt-6 divide-y divide-line">
          {lines.map((l) => (
            <li key={l.key} className="flex gap-4 py-4">
              <div className="relative h-20 w-16 shrink-0 bg-ivory">
                {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}
                <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-deep text-[10px] text-ivory">{l.quantity}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg leading-tight text-deep">{l.name}</p>
                <p className="mt-1 text-xs text-muted">{[l.size, ...Object.values(l.options)].filter(Boolean).join(" · ")}</p>
                {l.note && <p className="mt-1 line-clamp-2 text-xs italic text-aqua-teal">“{l.note}”</p>}
              </div>
              <p className="text-sm">{formatINR(l.unitPrice * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{quote ? formatINR(quote.subtotal) : "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{quote ? (quote.shipping ? formatINR(quote.shipping) : "Free") : "—"}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 font-serif text-2xl text-deep"><dt>Total</dt><dd>{quote ? formatINR(quote.total) : "—"}</dd></div>
        </dl>
        {quote && <ChargedInInr paise={quote.total} />}
        {error && <p role="alert" className="mt-4 border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{error}</p>}
        <button disabled={busy || !quote} className="btn-primary mt-6 w-full"><Lock size={14} /> {busy ? "Processing…" : quote ? `Pay ${formatINR(quote.total)}` : "Loading…"}</button>
        <p className="mt-4 text-center text-xs text-muted">Secure payment via Razorpay — UPI, cards, netbanking & wallets.</p>
      </aside>
    </form>
  );
}
