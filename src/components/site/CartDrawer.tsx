"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { X, Minus, Plus } from "lucide-react";
import { useCart } from "./CartProvider";
import { cn } from "@/lib/utils";
import { Price } from "@/components/site/Currency";

export function CartDrawer({ freeAbove }: { freeAbove: number }) {
  const { lines, drawerOpen, setDrawerOpen, subtotal, setQty, remove } = useCart();
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [setDrawerOpen]);
  const remaining = freeAbove * 100 - subtotal;

  return (
    <div className={cn("fixed inset-0 z-[60]", drawerOpen ? "visible" : "invisible")} role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div onClick={() => setDrawerOpen(false)} className={cn("absolute inset-0 bg-rich/50 transition-opacity duration-300", drawerOpen ? "opacity-100" : "opacity-0")} />
      <aside className={cn("absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory-light shadow-2xl transition-transform duration-500 ease-[var(--ease-luxe)]", drawerOpen ? "translate-x-0" : "translate-x-full")}>
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="text-2xl">Your bag</h2>
          <button onClick={() => setDrawerOpen(false)} aria-label="Close bag" className="p-1 text-deep"><X size={22} strokeWidth={1.4} /></button>
        </div>
        {freeAbove > 0 && lines.length > 0 && (
          <div className="border-b border-line bg-mist/50 px-6 py-3 text-center text-xs text-deep">
            {remaining > 0 ? <>Add <b className="font-medium"><Price paise={remaining} /></b> more for free shipping</> : "You’ve unlocked free shipping"}
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-6">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
              <p className="font-serif text-2xl text-deep">Your bag is empty</p>
              <p className="text-sm text-muted">Explore our latest kurtis and Anarkalis.</p>
              <Link href="/shop" onClick={() => setDrawerOpen(false)} className="btn-primary">Start shopping</Link>
            </div>
          ) : lines.map((l) => (
            <div key={l.key} className="flex gap-4 border-b border-line py-5">
              <Link href={`/product/${l.slug}`} onClick={() => setDrawerOpen(false)} className="relative h-28 w-21 shrink-0 overflow-hidden bg-ivory">
                {l.image && <Image src={l.image} alt={l.name} fill sizes="84px" className="object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <Link href={`/product/${l.slug}`} onClick={() => setDrawerOpen(false)} className="font-serif text-lg leading-tight text-deep">{l.name}</Link>
                  <button onClick={() => remove(l.key)} className="text-muted hover:text-danger" aria-label={`Remove ${l.name}`}><X size={16} /></button>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {[l.size && `Size: ${l.size}`, ...Object.entries(l.options).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(" · ")}
                </p>
                {l.note && <p className="mt-1 line-clamp-1 text-xs italic text-aqua-teal">“{l.note}”</p>}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center border border-line">
                    <button onClick={() => setQty(l.key, l.quantity - 1)} className="p-2 text-deep" aria-label="Decrease quantity"><Minus size={13} /></button>
                    <span className="w-8 text-center text-sm">{l.quantity}</span>
                    <button onClick={() => setQty(l.key, l.quantity + 1)} className="p-2 text-deep" aria-label="Increase quantity"><Plus size={13} /></button>
                  </div>
                  <span className="text-sm font-medium text-deep"><Price paise={l.unitPrice * l.quantity} /></span>
                </div>
              </div>
            </div>
          ))}
        </div>
        {lines.length > 0 && (
          <div className="border-t border-line px-6 py-5">
            <div className="mb-1 flex justify-between font-serif text-xl text-deep"><span>Subtotal</span><Price paise={subtotal} /></div>
            <p className="mb-4 text-xs text-muted">Shipping is calculated at checkout.</p>
            <Link href="/checkout" onClick={() => setDrawerOpen(false)} className="btn-primary w-full">Checkout</Link>
            <Link href="/cart" onClick={() => setDrawerOpen(false)} className="mt-3 block text-center text-[11px] uppercase tracking-[0.2em] text-deep underline-offset-4 hover:underline">View bag</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
