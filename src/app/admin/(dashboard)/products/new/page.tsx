import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const cats = await db.query.categories.findMany({ orderBy: [asc(schema.categories.sortOrder)], columns: { id: true, name: true } });
  return (
    <>
      <PageHeader title="New product" />
      <ProductForm categories={cats} initial={{
        name: "", slug: "", sku: "", categoryId: null, status: "active", price: "" as unknown as number, compareAtPrice: null, stock: 0,
        madeToOrder: false, isSoldOut: false, soldOutSizes: [], sizeChart: null, leadTimeDays: null, sizes: ["S", "M", "L", "XL"], fabric: "", occasion: "", shortDescription: "", description: "", details: "",
        customOptions: [], allowCustomMeasurements: true, allowNote: true, isFeatured: false, isNewArrival: true, seoTitle: "", seoDescription: "", images: [],
      }} />
    </>
  );
}
