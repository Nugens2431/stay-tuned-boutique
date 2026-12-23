import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { checkoutSchema } from "@/lib/checkout-schema";
import { priceCart, CartError } from "@/lib/pricing";
import { createRazorpayOrder, razorpayEnabled, RazorpayError } from "@/lib/razorpay";
import { upsertCustomer } from "@/lib/customers";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeIntlPhone, normalizePhone, orderNumber } from "@/lib/utils";

export async function POST(req: Request) {
  if (!(await rateLimit("checkout", 10, 60_000))) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  if (!razorpayEnabled()) return NextResponse.json({ error: "Online payments are not configured yet. Please contact us to order." }, { status: 503 });

  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check your details" }, { status: 400 });
  const { lines, customer, address, notes, marketingOptIn } = parsed.data;
  const india = address.country === "India";
  const phone = india ? normalizePhone(customer.phone) : normalizeIntlPhone(customer.phone);
  if (!phone) return NextResponse.json({ error: india ? "Enter a valid 10-digit mobile number" : "Enter your mobile number with country code, e.g. +65 8123 4567" }, { status: 400 });

  try {
    const cart = await priceCart(lines);
    const order = await db.transaction(async (tx) => {
      const customerId = await upsertCustomer(tx, { name: customer.name, phone, email: customer.email, address, marketingOptIn });
      const [o] = await tx.insert(schema.orders).values({
        customerId, customerName: customer.name, customerPhone: phone, customerEmail: customer.email,
        shippingAddress: address, subtotal: cart.subtotal, shipping: cart.shipping, discount: cart.discount, total: cart.total,
        customerNotes: notes || null,
      }).returning();
      await tx.insert(schema.orderItems).values(cart.lines.map((l) => ({
        orderId: o.id, productId: l.productId, name: l.name, imageUrl: l.imageUrl, size: l.size ?? null,
        options: l.options, measurements: l.measurements ?? null, note: l.note || null, unitPrice: l.unitPrice, quantity: l.quantity, lineTotal: l.lineTotal,
      })));
      return o;
    });

    const rzp = await createRazorpayOrder(order.total, orderNumber(order.number), { orderId: order.id });
    await db.update(schema.orders).set({ razorpayOrderId: rzp.id }).where(eq(schema.orders.id, order.id));

    return NextResponse.json({
      orderId: order.id, razorpayOrderId: rzp.id, amount: order.total, keyId: process.env.RAZORPAY_KEY_ID,
      orderNumber: orderNumber(order.number), prefill: { name: customer.name, email: customer.email, contact: phone },
    });
  } catch (e) {
    if (e instanceof CartError) return NextResponse.json({ error: e.message }, { status: 409 });
    // A short reference (no secrets) lets the owner match what the customer sees to the cause; details go to the server log.
    const ref = e instanceof RazorpayError ? `RZP-${e.status || "NET"}`
      : (e as { cause?: { code?: string }; code?: string })?.cause?.code || (e as { code?: string })?.code ? `DB-${(e as { cause?: { code?: string } }).cause?.code ?? (e as { code?: string }).code}`
      : "NET";
    console.error(`[checkout] ${ref}`, e);
    return NextResponse.json({ error: `We couldn’t start the payment. Please try again, or order on WhatsApp. (ref ${ref})` }, { status: 500 }); // not 502/504: Cloudflare replaces those with its own HTML page
  }
}
