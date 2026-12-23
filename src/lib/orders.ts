import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendEmail, emailShell, esc, detailsTable, measurementsTable, notifyRecipients, button } from "./email";
import { formatINR, orderNumber } from "./utils";
import { SITE_URL } from "./site";

/**
 * Marks an order paid exactly once (safe to call from both the browser callback and the webhook)
 * and decrements the internal stock count for ready-to-ship items (never shown publicly).
 */
export async function markOrderPaid(orderId: string, paymentId: string) {
  const updated = await db.transaction(async (tx) => {
    const [o] = await tx.update(schema.orders)
      .set({ paymentStatus: "paid", status: "confirmed", razorpayPaymentId: paymentId, paidAt: new Date() })
      .where(and(eq(schema.orders.id, orderId), ne(schema.orders.paymentStatus, "paid")))
      .returning();
    if (!o) return null;
    const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
    for (const it of items) {
      if (!it.productId) continue;
      await tx.update(schema.products)
        .set({ stock: sql`greatest(${schema.products.stock} - ${it.quantity}, 0)` })
        .where(and(eq(schema.products.id, it.productId), eq(schema.products.madeToOrder, false)));
    }
    return { order: o, items };
  });
  if (updated) void notifyOrderPaid(updated.order, updated.items);
  return updated;
}

async function notifyOrderPaid(o: typeof schema.orders.$inferSelect, items: (typeof schema.orderItems.$inferSelect)[]) {
  const no = orderNumber(o.number);
  const td = "padding:10px 0;border-bottom:1px solid #f0ebe1;vertical-align:top";
  const rows = items.map((i) => {
    const extras = [i.size && `Size: ${i.size}`, ...Object.entries(i.options ?? {}).map(([k, v]) => `${k}: ${v}`), i.note && `Note: ${i.note}`].filter(Boolean) as string[];
    return `<tr><td style="${td}"><b>${esc(i.name)}</b> × ${i.quantity}${extras.length ? `<br><span style="color:#7a8486;font-size:13px">${extras.map(esc).join("<br>")}</span>` : ""}${i.measurements ? `<br><span style="color:#7a8486;font-size:13px">Custom measurements included</span>` : ""}</td><td style="${td};text-align:right;white-space:nowrap">${formatINR(i.lineTotal)}</td></tr>`;
  }).join("");
  const totals = [["Subtotal", o.subtotal], ["Shipping", o.shipping], ["Discount", -(o.discount ?? 0)]].filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:4px 0;color:#7a8486">${k}</td><td style="padding:4px 0;text-align:right">${formatINR(Number(v))}</td></tr>`).join("");
  const table = `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}${totals}<tr><td style="padding-top:10px"><b>Total paid</b></td><td style="text-align:right;padding-top:10px"><b>${formatINR(o.total)}</b></td></tr></table>`;
  const a = o.shippingAddress;
  const address = [a.line1, a.line2, `${a.city}${a.state ? `, ${a.state}` : ""} – ${a.pincode}`, a.country].filter(Boolean).join("\n");

  const jobs: Promise<unknown>[] = [];
  if (o.customerEmail) {
    jobs.push(sendEmail(o.customerEmail, `Order ${no} confirmed — Stay Tuned Boutique`, emailShell(`Thank you, ${esc(o.customerName.split(" ")[0])}!`,
      `<p>We’ve received your payment for order <b>${no}</b>. Customised pieces are made for you and shipped once ready — we’ll keep you updated.</p>${table}${detailsTable([["Delivering to", address]])}${button(`${SITE_URL}/order/${o.id}`, "View your order")}`)));
  }
  const owners = await notifyRecipients();
  if (owners.length) {
    const meas = items.filter((i) => i.measurements).map((i) => `<p style="margin:18px 0 0;color:#7a8486">Measurements — ${esc(i.name)}</p>${measurementsTable(i.measurements)}`).join("");
    jobs.push(sendEmail(owners, `New order ${no} — ${formatINR(o.total)} · ${o.customerName}`, emailShell(`New paid order ${no}`,
      `${detailsTable([["Customer", o.customerName], ["Phone", o.customerPhone], ["Email", o.customerEmail], ["Ship to", address], ["Customer note", o.customerNotes]])}${table}${meas}${button(`${SITE_URL}/admin/orders/${o.id}`, "Open in admin")}`),
      { replyTo: o.customerEmail || undefined }));
  }
  await Promise.allSettled(jobs);
}
