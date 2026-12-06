import { NextResponse } from "next/server";
import { z } from "zod";
import { cartLineSchema } from "@/lib/cart-types";
import { priceCart, CartError } from "@/lib/pricing";

export async function POST(req: Request) {
  const parsed = z.object({ lines: z.array(cartLineSchema).max(30) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid bag" }, { status: 400 });
  try {
    const c = await priceCart(parsed.data.lines);
    return NextResponse.json({ subtotal: c.subtotal, shipping: c.shipping, discount: c.discount, total: c.total, lines: c.lines.map((l) => ({ productId: l.productId, unitPrice: l.unitPrice })) });
  } catch (e) {
    if (e instanceof CartError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error(e);
    return NextResponse.json({ error: "Could not price your bag" }, { status: 500 });
  }
}
