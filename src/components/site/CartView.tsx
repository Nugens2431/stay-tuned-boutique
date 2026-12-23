"use client";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { Price } from "@/components/site/Currency";

export function CartView() {
  const { lines, ready, subtotal, setQty, remove } = useCart();
  if (!ready) return <div className="h-64" />;
  if (!lines.length) return (
    <div className="py-20 text-center">
      <p className="font-serif text-3xl text-deep">Your bag is empty</p>
      <Link href="/shop" className="btn-primary mt-8">Continue shopping</Link>
    </div>
  );
  return (
    <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
      <ul className="divide-y divide-line border-y border-line">
        {lines.map((l) => (
          <li key={l.key} className="flex gap-5 py-6">
            <Link href={`/product/${l.slug}`} className="relative h-36 w-28 shrink-0 bg-ivory">{l.image && <Image src={l.image} alt={l.name} fill sizes="112px" className="object-cover" />}</Link>
            <div className="flex flex-1 flex-col">
              <div className="flex justify-between gap-4">
                <Link href={`/product/${l.slug}`} className="font-serif text-2xl leading-tight text-deep">{l.name}</Link>
                <button onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="text-muted hover:text-danger"><X size={18} /></button>
              </div>
              <p className="mt-2 text-sm text-muted">{[l.size && `Size: ${l.size}`, ...Object.entries(l.options).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(" · ")}</p>
              {l.measurements && <p className="mt-1 text-xs text-aqua-teal">Custom measurements added</p>}
              {l.note && <p className="mt-1 line-clamp-2 text-xs italic text-muted">Note: {l.note}</p>}
              <div className="mt-auto flex items-center justify-between pt-4">
                <div className="flex items-center border border-line">
                  <button onClick={() => setQty(l.key, l.quantity - 1)} className="p-2.5" aria-label="Decrease"><Minus size={14} /></button>
                  <span className="w-8 text-center text-sm">{l.quantity}</span>
                  <button onClick={() => setQty(l.key, l.quantity + 1)} className="p-2.5" aria-label="Increase"><Plus size={14} /></button>
                </div>
                <span className="font-medium text-deep"><Price paise={l.unitPrice * l.quantity} /></span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit bg-white p-8 ring-1 ring-line">
        <div className="flex justify-between font-serif text-2xl text-deep"><span>Subtotal</span><Price paise={subtotal} /></div>
        <p className="mt-2 text-xs text-muted">Shipping and final total are confirmed at checkout.</p>
        <Link href="/checkout" className="btn-primary mt-6 w-full">Proceed to checkout</Link>
        <Link href="/shop" className="mt-4 block text-center text-[11px] uppercase tracking-[0.2em] text-deep hover:underline">Continue shopping</Link>
      </aside>
    </div>
  );
}
