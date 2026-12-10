"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { REVIEW_SOURCES } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { normalizePhone } from "@/lib/utils";

type R = { error: string; ok?: string };

function refresh(productSlug?: string | null) {
  revalidatePath("/reviews");
  revalidatePath("/");
  revalidatePath("/admin/reviews");
  if (productSlug) revalidatePath(`/product/${productSlug}`);
}

async function slugOf(productId: string | null) {
  if (!productId) return null;
  return (await db.query.products.findFirst({ where: eq(schema.products.id, productId), columns: { slug: true } }))?.slug ?? null;
}

export async function setReviewStatus(id: string, status: "approved" | "hidden" | "pending") {
  await requireAdmin();
  const [r] = await db.update(schema.reviews).set({ status, updatedAt: new Date() }).where(eq(schema.reviews.id, id)).returning({ productId: schema.reviews.productId });
  refresh(await slugOf(r?.productId ?? null));
}

export async function toggleReviewFeatured(id: string, featured: boolean) {
  await requireAdmin();
  const [r] = await db.update(schema.reviews).set({ featured, updatedAt: new Date() }).where(eq(schema.reviews.id, id)).returning({ productId: schema.reviews.productId });
  refresh(await slugOf(r?.productId ?? null));
}

export async function deleteReview(id: string) {
  await requireAdmin();
  const [r] = await db.delete(schema.reviews).where(eq(schema.reviews.id, id)).returning({ productId: schema.reviews.productId });
  refresh(await slugOf(r?.productId ?? null));
}

export async function saveReviewReply(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const reply = String(fd.get("reply") ?? "").trim().slice(0, 1000) || null;
  const [r] = await db.update(schema.reviews).set({ reply, updatedAt: new Date() }).where(eq(schema.reviews.id, id)).returning({ productId: schema.reviews.productId });
  refresh(await slugOf(r?.productId ?? null));
  return { error: "", ok: reply ? "Reply saved" : "Reply removed" };
}

const manual = z.object({
  name: z.string().trim().min(2, "Customer name is required").max(60),
  city: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(16).optional(),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(100).optional(),
  body: z.string().trim().min(5, "Paste the customer's review").max(2000),
  source: z.enum(REVIEW_SOURCES),
  productId: z.string().uuid().optional().or(z.literal("")),
  consent: z.literal("on", { error: "Confirm the customer agreed to have their review published" }),
});

/** Adds a real review the boutique received elsewhere (WhatsApp, Instagram, Google, in store). */
export async function addManualReview(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== ""));
  const p = manual.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  const phone = d.phone ? normalizePhone(d.phone) : null;
  if (d.phone && !phone) return { error: "Enter a valid 10-digit mobile number or leave it blank" };
  const { hasPaidOrder } = await import("@/lib/reviews");
  await db.insert(schema.reviews).values({
    productId: d.productId || null, name: d.name, city: d.city || null, phone, rating: d.rating, title: d.title || null, body: d.body,
    source: d.source, verified: phone ? await hasPaidOrder(phone) : false, status: "approved",
  });
  refresh(await slugOf(d.productId || null));
  return { error: "", ok: "Review added and published" };
}
