import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, gte, ilike, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";

const p = schema.products;

export type SortKey = "new" | "price-asc" | "price-desc" | "featured";
export const PAGE_SIZE = 12;

export const getCategories = cache(async () =>
  db.query.categories.findMany({ where: eq(schema.categories.isActive, true), orderBy: [asc(schema.categories.sortOrder), asc(schema.categories.name)] }));

/** Active categories that have at least one active product (for homepage tiles). */
export const getStockedCategories = cache(async () => {
  const rows = await db.selectDistinct({ id: p.categoryId }).from(p).where(eq(p.status, "active"));
  const ids = new Set(rows.map((r) => r.id));
  return (await getCategories()).filter((c) => ids.has(c.id));
});

export const getCategoryBySlug = cache(async (slug: string) =>
  db.query.categories.findFirst({ where: and(eq(schema.categories.slug, slug), eq(schema.categories.isActive, true)) }));

export async function getProducts(opts: {
  categoryId?: string; q?: string; sort?: SortKey; min?: number; max?: number; page?: number;
  featured?: boolean; newArrivals?: boolean; limit?: number;
} = {}) {
  const where: SQL[] = [eq(p.status, "active")];
  if (opts.categoryId) where.push(eq(p.categoryId, opts.categoryId));
  if (opts.featured) where.push(eq(p.isFeatured, true));
  if (opts.newArrivals) where.push(eq(p.isNewArrival, true));
  if (opts.min) where.push(gte(p.price, opts.min * 100));
  if (opts.max) where.push(lte(p.price, opts.max * 100));
  if (opts.q) {
    const term = `%${opts.q.trim()}%`;
    where.push(or(ilike(p.name, term), ilike(p.fabric, term), ilike(p.occasion, term), ilike(p.shortDescription, term))!);
  }
  const orderBy = opts.sort === "price-asc" ? [asc(p.price)] : opts.sort === "price-desc" ? [desc(p.price)]
    : opts.sort === "featured" ? [desc(p.isFeatured), desc(p.createdAt)] : [desc(p.createdAt)];
  const limit = opts.limit ?? PAGE_SIZE;
  const page = Math.max(1, opts.page ?? 1);
  const cond = and(...where);
  const [items, [{ count }]] = await Promise.all([
    db.query.products.findMany({ where: cond, orderBy, limit, offset: (page - 1) * limit, with: { images: { orderBy: [asc(schema.productImages.sortOrder)], limit: 2 }, category: true } }),
    db.select({ count: sql<number>`count(*)::int` }).from(p).where(cond),
  ]);
  return { items, total: count, page, pages: Math.max(1, Math.ceil(count / limit)) };
}

export const getProductBySlug = cache(async (slug: string) =>
  db.query.products.findFirst({
    where: and(eq(p.slug, slug), eq(p.status, "active")),
    with: { images: { orderBy: [asc(schema.productImages.sortOrder)] }, category: true },
  }));

export async function getRelated(productId: string, categoryId: string | null, limit = 4) {
  return db.query.products.findMany({
    where: and(eq(p.status, "active"), ne(p.id, productId), categoryId ? eq(p.categoryId, categoryId) : undefined),
    orderBy: [desc(p.isFeatured), desc(p.createdAt)], limit, with: { images: { orderBy: [asc(schema.productImages.sortOrder)], limit: 2 } },
  });
}

export type ProductWithImages = Awaited<ReturnType<typeof getProducts>>["items"][number];
