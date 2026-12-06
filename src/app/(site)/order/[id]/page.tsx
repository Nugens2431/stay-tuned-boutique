import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { CheckCircle2, Clock } from "lucide-react";
import { db, schema } from "@/db";
import { formatINR, orderNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true } });
  if (!o) notFound();
  const paid = o.paymentStatus === "paid";
  return (
    <div className="container-x max-w-3xl py-16 lg:py-24">
      <div className="text-center">
        {paid ? <CheckCircle2 className="mx-auto text-aqua-teal" size={52} strokeWidth={1.2} /> : <Clock className="mx-auto text-gold" size={52} strokeWidth={1.2} />}
        <p className="eyebrow mt-6">Order {orderNumber(o.number)}</p>
        <h1 className="mt-3 text-5xl">{paid ? `Thank you, ${o.customerName.split(" ")[0]}` : "Payment pending"}</h1>
        <div className="gold-rule mx-auto mt-5" />
        <p className="mx-auto mt-5 max-w-md text-[15px] leading-7 text-muted">
          {paid ? "Your order is confirmed. We’ll contact you on your mobile number with updates — custom pieces may get a quick call to confirm measurements."
            : "We haven’t received payment confirmation yet. If money was deducted, it will update here within a few minutes — no need to pay again."}
        </p>
      </div>
      <div className="mt-12 border border-line bg-white p-6 sm:p-8">
        <ul className="divide-y divide-line">
          {o.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-4">
              <div>
                <p className="font-serif text-xl text-deep">{i.name} <span className="text-sm text-muted">× {i.quantity}</span></p>
                <p className="text-xs text-muted">{[i.size, ...Object.values(i.options)].filter(Boolean).join(" · ")}</p>
                {i.note && <p className="mt-1 text-xs italic text-aqua-teal">“{i.note}”</p>}
              </div>
              <p className="text-sm">{formatINR(i.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatINR(o.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{o.shipping ? formatINR(o.shipping) : "Free"}</dd></div>
          <div className="flex justify-between font-serif text-2xl text-deep"><dt>Total</dt><dd>{formatINR(o.total)}</dd></div>
        </dl>
        <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
          <p className="label">Shipping to</p>
          <p>{o.shippingAddress.line1}{o.shippingAddress.line2 && `, ${o.shippingAddress.line2}`}, {o.shippingAddress.city}, {o.shippingAddress.state} – {o.shippingAddress.pincode}</p>
        </div>
      </div>
      <div className="mt-10 text-center"><Link href="/shop" className="btn-outline">Continue shopping</Link></div>
    </div>
  );
}
