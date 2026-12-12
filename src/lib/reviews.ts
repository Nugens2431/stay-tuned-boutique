import "server-only";
import { cache } from "react";
import { and, desc, eq, isNull, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";

const r = schema.reviews;

/** If the reviews migration hasn't run yet (Postgres 42P01 = undefined table), show no reviews instead of crashing pages. */
async function safe<T>(q: () => Promise<T>, empty: T): Promise<T> {
  try { return await q(); } catch (e) {
    const code = (e as { code?: string; cause?: { code?: string } }).cause?.code ?? (e as { code?: string }).code;
    if (code === "42P01") { console.warn("[reviews] table missing — run `npm run db:migrate`"); return empty; }
    throw e;
  }
}

export type ReviewSummary = { count: number; average: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> };

/** Approved-review stats. `productId: null` = store reviews only; omitted = all reviews. */
export const getReviewSummary = cache(async (productId?: string | null): Promise<ReviewSummary> => {
  const where: SQL[] = [eq(r.status, "approved")];
  if (productId) where.push(eq(r.productId, productId));
  else if (productId === null) where.push(isNull(r.productId));
  const rows = await safe(() => db.select({ rating: r.rating, n: sql<number>`count(*)::int` }).from(r).where(and(...where)).groupBy(r.rating), []);
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as ReviewSummary["distribution"];
  let count = 0, total = 0;
  for (const { rating, n } of rows) {
    if (rating >= 1 && rating <= 5) { distribution[rating as 1] = n; count += n; total += n * rating; }
  }
  return { count, average: count ? Math.round((total / count) * 10) / 10 : 0, distribution };
});

export const getApprovedReviews = cache(async (opts: { productId?: string; featured?: boolean; limit?: number; offset?: number } = {}) => {
  const where: SQL[] = [eq(r.status, "approved")];
  if (opts.productId) where.push(eq(r.productId, opts.productId));
  if (opts.featured) where.push(eq(r.featured, true));
  return safe(() => db.query.reviews.findMany({
    where: and(...where),
    orderBy: [desc(r.featured), desc(r.createdAt)],
    limit: opts.limit ?? 50, offset: opts.offset ?? 0,
    columns: { phone: false }, // never sent to the browser
    with: { product: { columns: { name: true, slug: true } } },
  }), []);
});

/** A review is "verified" when the phone number has a paid order. */
export async function hasPaidOrder(phone: string) {
  const row = await db.query.orders.findFirst({
    where: and(eq(schema.orders.customerPhone, phone), eq(schema.orders.paymentStatus, "paid")), columns: { id: true },
  });
  return !!row;
}

export const SOURCE_LABEL: Record<(typeof schema.REVIEW_SOURCES)[number], string> = {
  website: "Website", whatsapp: "WhatsApp", instagram: "Instagram", google: "Google", in_store: "In store",
};
