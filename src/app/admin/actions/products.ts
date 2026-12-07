"use server";
import { z } from "zod";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const rupees = z.coerce.number().min(0).max(10_000_000);
const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Name is required").max(140),
  slug: z.string().trim().max(90).optional(),
  sku: z.string().trim().max(60).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  status: z.enum(["draft", "active", "archived"]),
  price: rupees.refine((v) => v > 0, "Price must be greater than 0"),
  compareAtPrice: rupees.nullable().optional(),
  stock: z.coerce.number().int().min(0).max(100000),
  isSoldOut: z.boolean().default(false),
  soldOutSizes: z.array(z.string().trim().max(40)).max(30).default([]),
  sizeChart: z.object({ columns: z.array(z.string().trim().max(30)).min(1).max(10), rows: z.array(z.array(z.string().trim().max(30)).max(10)).max(40), note: z.string().trim().max(200).optional() }).nullable().optional(),
  madeToOrder: z.boolean(),
  leadTimeDays: z.coerce.number().int().min(0).max(120).nullable().optional(),
  sizes: z.array(z.string().trim().min(1).max(30)).max(20),
  fabric: z.string().trim().max(80).optional(),
  occasion: z.string().trim().max(80).optional(),
  shortDescription: z.string().trim().max(300).optional(),
  description: z.string().trim().max(6000).optional(),
  details: z.string().trim().max(3000).optional(),
  customOptions: z.array(z.object({
    name: z.string().trim().min(1).max(60), required: z.boolean(), hint: z.string().trim().max(200).optional(),
    type: z.enum(["chips", "select", "text", "checkboxes"]).default("chips"),
    placeholder: z.string().trim().max(80).optional(),
    showIf: z.object({ group: z.string().trim().min(1).max(60), choice: z.string().trim().min(1).max(80) }).nullable().optional(),
    choices: z.array(z.object({ label: z.string().trim().min(1).max(80).refine((l) => !l.includes(","), "Option labels can’t contain commas"), priceDelta: rupees })).max(60),
  }).refine((g) => (g.type !== "chips" && g.type !== "checkboxes") || g.choices.length > 0, { message: "Button and checkbox options need at least one choice" })).max(15),
  allowCustomMeasurements: z.boolean(),
  allowNote: z.boolean().default(true),
  isFeatured: z.boolean(),
  isNewArrival: z.boolean(),
  seoTitle: z.string().trim().max(70).optional(),
  seoDescription: z.string().trim().max(170).optional(),
  images: z.array(z.object({ url: z.string().min(1).max(600), alt: z.string().trim().max(160).optional() })).max(12),
});
export type ProductPayload = z.input<typeof productSchema>;

export async function saveProduct(_: { error: string }, fd: FormData): Promise<{ error: string }> {
  await requireAdmin();
  let data: z.infer<typeof productSchema>;
  try {
    const parsed = productSchema.safeParse(JSON.parse(String(fd.get("payload"))));
    if (!parsed.success) return { error: `${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}` };
    data = parsed.data;
  } catch { return { error: "Invalid form data" }; }

  const slug = slugify(data.slug || data.name);
  if (!slug) return { error: "Please enter a valid name or URL slug." };
  const clash = await db.query.products.findFirst({ where: and(eq(schema.products.slug, slug), data.id ? ne(schema.products.id, data.id) : undefined), columns: { id: true } });
  if (clash) return { error: `The URL “${slug}” is already used by another product.` };
  if (data.compareAtPrice && data.compareAtPrice <= data.price) data.compareAtPrice = null;
  const names = new Set<string>();
  for (const g of data.customOptions) {
    if (names.has(g.name)) return { error: `Two options are called “${g.name}”. Option names must be unique.` };
    names.add(g.name);
  }
  for (const g of data.customOptions) {
    if (!g.showIf) continue;
    const parent = data.customOptions.find((x) => x.name === g.showIf!.group);
    if (!parent || parent === g || !parent.choices.some((c) => c.label === g.showIf!.choice)) {
      return { error: `“${g.name}” is set to show when ${g.showIf.group} = ${g.showIf.choice}, but that choice doesn’t exist.` };
    }
  }

  const values = {
    name: data.name, slug, sku: data.sku || null, categoryId: data.categoryId || null, status: data.status,
    price: Math.round(data.price * 100), compareAtPrice: data.compareAtPrice ? Math.round(data.compareAtPrice * 100) : null,
    stock: data.stock, isSoldOut: data.isSoldOut, soldOutSizes: data.soldOutSizes.filter((s) => data.sizes.includes(s)),
    sizeChart: data.sizeChart && data.sizeChart.rows.some((r) => r.some((c) => c)) ? { ...data.sizeChart, rows: data.sizeChart.rows.filter((r) => r.some((c) => c)) } : null,
    madeToOrder: data.madeToOrder, leadTimeDays: data.leadTimeDays ?? null, sizes: data.sizes,
    fabric: data.fabric || null, occasion: data.occasion || null, shortDescription: data.shortDescription || null,
    description: data.description || null, details: data.details || null,
    customOptions: data.customOptions.map((g) => ({ ...g, hint: g.hint || undefined, placeholder: g.placeholder || undefined, showIf: g.showIf || undefined, choices: g.choices.map((c) => ({ label: c.label, priceDelta: Math.round(c.priceDelta * 100) })) })),
    allowCustomMeasurements: data.allowCustomMeasurements, allowNote: data.allowNote, isFeatured: data.isFeatured, isNewArrival: data.isNewArrival,
    seoTitle: data.seoTitle || null, seoDescription: data.seoDescription || null,
  };

  const id = await db.transaction(async (tx) => {
    let pid = data.id;
    if (pid) await tx.update(schema.products).set(values).where(eq(schema.products.id, pid));
    else [{ id: pid }] = await tx.insert(schema.products).values(values).returning({ id: schema.products.id });
    await tx.delete(schema.productImages).where(eq(schema.productImages.productId, pid!));
    if (data.images.length) {
      await tx.insert(schema.productImages).values(data.images.map((im, i) => ({ productId: pid!, url: im.url, alt: im.alt || data.name, sortOrder: i })));
    }
    return pid!;
  });

  revalidatePath("/", "layout");
  redirect(`/admin/products/${id}?saved=1`);
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(fd.get("id"));
  const used = await db.query.orderItems.findFirst({ where: eq(schema.orderItems.productId, id), columns: { id: true } });
  if (used) await db.update(schema.products).set({ status: "archived" }).where(eq(schema.products.id, id)); // keep order history intact
  else await db.delete(schema.products).where(eq(schema.products.id, id));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function toggleSoldOut(fd: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(fd.get("id"));
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, id), columns: { isSoldOut: true } });
  if (p) await db.update(schema.products).set({ isSoldOut: !p.isSoldOut }).where(eq(schema.products.id, id));
  revalidatePath("/", "layout");
}

export async function setProductStatus(fd: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(fd.get("id"));
  const status = z.enum(["draft", "active", "archived"]).parse(fd.get("status"));
  await db.update(schema.products).set({ status }).where(eq(schema.products.id, id));
  revalidatePath("/", "layout");
}
