import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader, btnDanger } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { deleteProduct } from "@/app/admin/actions/products";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p, cats] = await Promise.all([
    db.query.products.findFirst({ where: eq(schema.products.id, id), with: { images: { orderBy: [asc(schema.productImages.sortOrder)] } } }),
    db.query.categories.findMany({ orderBy: [asc(schema.categories.sortOrder)], columns: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  return (
    <>
      <PageHeader title={p.name} description={saved ? "✓ Changes saved" : undefined} actions={
        <form action={deleteProduct}><input type="hidden" name="id" value={p.id} />
          <ConfirmSubmit className={btnDanger} message="Delete this product? Products with past orders are archived instead.">Delete</ConfirmSubmit></form>
      } />
      <ProductForm key={p.updatedAt.toISOString()} categories={cats} initial={{
        id: p.id, name: p.name, slug: p.slug, sku: p.sku ?? "", categoryId: p.categoryId, status: p.status,
        price: p.price > 0 ? p.price / 100 : ("" as unknown as number), compareAtPrice: p.compareAtPrice ? p.compareAtPrice / 100 : null, stock: p.stock,
        madeToOrder: p.madeToOrder, isSoldOut: p.isSoldOut, soldOutSizes: p.soldOutSizes, sizeChart: p.sizeChart, leadTimeDays: p.leadTimeDays, sizes: p.sizes, fabric: p.fabric ?? "", occasion: p.occasion ?? "",
        shortDescription: p.shortDescription ?? "", description: p.description ?? "", details: p.details ?? "",
        customOptions: p.customOptions.map((g) => ({ ...g, choices: g.choices.map((c) => ({ label: c.label, priceDelta: c.priceDelta / 100 })) })),
        allowCustomMeasurements: p.allowCustomMeasurements, allowNote: p.allowNote, isFeatured: p.isFeatured, isNewArrival: p.isNewArrival,
        seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "", images: p.images.map((i) => ({ url: i.url, alt: i.alt ?? "" })),
      }} />
    </>
  );
}
