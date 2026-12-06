import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendEmail, emailShell, esc } from "./email";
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
  const rows = items.map((i) => `<tr><td style="padding:6px 0">${esc(i.name)}${i.size ? ` · ${esc(i.size)}` : ""} × ${i.quantity}</td><td style="text-align:right">${formatINR(i.lineTotal)}</td></tr>`).join("");
  const table = `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}<tr><td style="padding-top:10px;border-top:1px solid #ddd"><b>Total</b></td><td style="text-align:right;padding-top:10px;border-top:1px solid #ddd"><b>${formatINR(o.total)}</b></td></tr></table>`;
  if (o.customerEmail) {
    await sendEmail(o.customerEmail, `Order ${no} confirmed — Stay Tuned Boutique`, emailShell(`Thank you, ${esc(o.customerName)}`,
      `<p>We’ve received your payment for order <b>${no}</b>. We’ll update you as soon as it’s on its way.</p>${table}<p style="margin-top:20px"><a href="${SITE_URL}/order/${o.id}" style="color:#0B6B74">View your order</a></p>`));
  }
  const owner = process.env.ORDER_NOTIFY_EMAIL;
  if (owner) {
    await sendEmail(owner, `New order ${no} — ${formatINR(o.total)}`, emailShell(`New paid order ${no}`,
      `<p>${esc(o.customerName)} · ${esc(o.customerPhone)}</p>${table}<p><a href="${SITE_URL}/admin/orders/${o.id}">Open in admin</a></p>`));
  }
}
