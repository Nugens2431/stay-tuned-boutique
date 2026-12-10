import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ["", "/shop", "/collections", "/custom-orders", "/about", "/reviews", "/contact", "/policies/shipping", "/policies/refund", "/policies/exchange", "/policies/privacy", "/policies/terms"]
    .map((p) => ({ url: SITE_URL + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
  try {
    const [cats, prods] = await Promise.all([
      db.select({ slug: schema.categories.slug, updatedAt: schema.categories.updatedAt }).from(schema.categories).where(eq(schema.categories.isActive, true)),
      db.select({ slug: schema.products.slug, updatedAt: schema.products.updatedAt }).from(schema.products).where(eq(schema.products.status, "active")),
    ]);
    return [
      ...statics,
      ...cats.map((c) => ({ url: `${SITE_URL}/collections/${c.slug}`, lastModified: c.updatedAt, priority: 0.8 })),
      ...prods.map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, lastModified: p.updatedAt, priority: 0.9 })),
    ];
  } catch {
    return statics;
  }
}
