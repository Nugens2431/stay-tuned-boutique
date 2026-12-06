import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, MessageCircle, Phone, Mail } from "lucide-react";
import { db, schema } from "@/db";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/db/schema";
import { Card, Badge, PageHeader, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateOrder } from "@/app/admin/actions/manage";
import { MEASUREMENT_FIELDS } from "@/lib/site";
import { formatDateTime, formatINR, orderNumber, whatsappLink } from "@/lib/utils";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true } });
  if (!o) notFound();
  const no = orderNumber(o.number);
  const a = o.shippingAddress;

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-deep"><ArrowLeft size={14} /> Orders</Link>
      <PageHeader title={no} description={`Placed ${formatDateTime(o.createdAt)}`} actions={<><Badge value={o.paymentStatus} /><Badge value={o.status} /></>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title={`Items (${o.items.length})`}>
            <ul className="-my-3 divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.id} className="py-4">
                  <div className="flex gap-4">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded bg-ivory">{i.imageUrl && <Image src={i.imageUrl} alt="" fill sizes="64px" className="object-cover" />}</div>
                    <div className="flex-1">
                      <div className="flex justify-between gap-4">
                        <p className="font-medium text-deep">{i.productId ? <Link href={`/admin/products/${i.productId}`} className="hover:underline">{i.name}</Link> : i.name}</p>
                        <p className="font-medium">{formatINR(i.lineTotal)}</p>
                      </div>
                      <p className="mt-1 text-sm text-muted">{formatINR(i.unitPrice)} × {i.quantity}{i.size && ` · Size: ${i.size}`}</p>
                      {Object.entries(i.options).length > 0 && <p className="mt-1 text-sm text-muted">{Object.entries(i.options).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
                    </div>
                  </div>
                  {i.note && (
                    <div className="mt-3 rounded-md border border-aqua-blue/40 bg-mist/40 p-3 text-sm">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-aqua-teal">Customisation request</p>
                      <p className="whitespace-pre-line">{i.note}</p>
                    </div>
                  )}
                  {i.measurements && (
                    <div className="mt-3 rounded-md border border-gold/40 bg-ivory/50 p-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold-dark">Custom measurements (inches)</p>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                        {MEASUREMENT_FIELDS.filter((f) => i.measurements?.[f.key]).map((f) => <div key={f.key}><dt className="text-xs text-muted">{f.label}</dt><dd className="font-medium">{i.measurements![f.key]}</dd></div>)}
                      </dl>
                      {i.measurements.notes && <p className="mt-2 text-sm"><span className="text-muted">Notes:</span> {i.measurements.notes}</p>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatINR(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{o.shipping ? formatINR(o.shipping) : "Free"}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>−{formatINR(o.discount)}</dd></div>}
              <div className="flex justify-between text-base font-semibold text-deep"><dt>Total</dt><dd>{formatINR(o.total)}</dd></div>
            </dl>
          </Card>
          {o.customerNotes && <Card title="Customer notes"><p className="whitespace-pre-line text-sm">{o.customerNotes}</p></Card>}
          <Card title="Update order">
            <ActionForm action={updateOrder} submitLabel="Update order">
              <input type="hidden" name="id" value={o.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className="label">Order status</span><select name="status" defaultValue={o.status} className={inputCls}>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select></label>
                <label><span className="label">Payment status</span><select name="paymentStatus" defaultValue={o.paymentStatus} className={inputCls}>{PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
                <label><span className="label">Courier</span><input name="courier" defaultValue={o.courier ?? ""} placeholder="e.g. Delhivery" className={inputCls} /></label>
                <label><span className="label">Tracking number</span><input name="trackingNumber" defaultValue={o.trackingNumber ?? ""} className={inputCls} /></label>
                <label className="sm:col-span-2"><span className="label">Internal notes</span><textarea name="adminNotes" rows={3} defaultValue={o.adminNotes ?? ""} className={inputCls} /></label>
              </div>
            </ActionForm>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium text-deep">{o.customerId ? <Link href={`/admin/customers/${o.customerId}`} className="hover:underline">{o.customerName}</Link> : o.customerName}</p>
            <div className="mt-3 space-y-2 text-sm">
              <a href={`tel:${o.customerPhone}`} className="flex items-center gap-2 text-ink hover:text-aqua-teal"><Phone size={14} /> {o.customerPhone}</a>
              {o.customerEmail && <a href={`mailto:${o.customerEmail}`} className="flex items-center gap-2 text-ink hover:text-aqua-teal"><Mail size={14} /> {o.customerEmail}</a>}
            </div>
            <a href={whatsappLink(o.customerPhone, `Hi ${o.customerName.split(" ")[0]}, this is Stay Tuned Boutique regarding your order ${no}.`)} target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#25D366] px-4 py-2 text-sm font-medium text-white hover:opacity-90"><MessageCircle size={15} /> WhatsApp customer</a>
          </Card>
          <Card title="Shipping address">
            <address className="text-sm not-italic leading-6">{o.customerName}<br />{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{a.city}, {a.state} – {a.pincode}<br />{a.country}</address>
            {o.trackingNumber && <p className="mt-3 text-sm"><span className="text-muted">Tracking:</span> {o.courier} {o.trackingNumber}</p>}
          </Card>
          <Card title="Payment">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd><Badge value={o.paymentStatus} /></dd></div>
              {o.paidAt && <div className="flex justify-between gap-3"><dt className="text-muted">Paid at</dt><dd>{formatDateTime(o.paidAt)}</dd></div>}
              {o.razorpayOrderId && <div className="flex justify-between gap-3"><dt className="text-muted">Razorpay order</dt><dd className="truncate font-mono text-xs">{o.razorpayOrderId}</dd></div>}
              {o.razorpayPaymentId && <div className="flex justify-between gap-3"><dt className="text-muted">Payment ID</dt><dd className="truncate font-mono text-xs">{o.razorpayPaymentId}</dd></div>}
            </dl>
            {o.razorpayPaymentId && <a href={`https://dashboard.razorpay.com/app/payments/${o.razorpayPaymentId}`} target="_blank" rel="noopener noreferrer" className="mt-3 block text-xs text-aqua-teal hover:underline">Open in Razorpay dashboard ↗</a>}
          </Card>
        </div>
      </div>
    </>
  );
}
