import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/orders";

/** Razorpay webhook — subscribe to payment.captured, order.paid and payment.failed. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") ?? "")) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  const evt = JSON.parse(raw) as { event: string; payload: { payment?: { entity: { id: string; order_id: string } } } };
  const pay = evt.payload.payment?.entity;
  if (!pay?.order_id) return NextResponse.json({ ok: true });

  const order = await db.query.orders.findFirst({ where: eq(schema.orders.razorpayOrderId, pay.order_id) });
  if (!order) return NextResponse.json({ ok: true });

  if (evt.event === "payment.captured" || evt.event === "order.paid") {
    await markOrderPaid(order.id, pay.id);
  } else if (evt.event === "payment.failed") {
    await db.update(schema.orders).set({ paymentStatus: "failed" })
      .where(and(eq(schema.orders.id, order.id), eq(schema.orders.paymentStatus, "pending")));
  }
  return NextResponse.json({ ok: true });
}
