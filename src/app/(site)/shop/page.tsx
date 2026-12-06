import type { Metadata } from "next";
import { getStockedCategories as getCategories, getProducts, type SortKey } from "@/lib/catalog";
import { ProductListing } from "@/components/site/ProductListing";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";

type SP = Promise<{ q?: string; sort?: string; page?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `Search: ${q}` : "Shop Kurtis, Anarkalis & Ethnic Wear",
    description: "Browse handcrafted kurtis, Anarkalis, embroidered dresses and traditional outfits — available in standard sizes or custom-stitched to your measurements.",
    alternates: { canonical: "/shop" },
    robots: q ? { index: false, follow: true } : undefined,
  };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [cats, res] = await Promise.all([
    getCategories(),
    getProducts({ q: sp.q, sort: (sp.sort as SortKey) ?? "featured", page: Number(sp.page) || 1 }),
  ]);
  return (
    <div className="container-x py-10 lg:py-14">
      <Breadcrumbs items={[{ name: "Shop" }]} />
      <header className="py-10 text-center lg:py-14">
        <p className="eyebrow">{sp.q ? "Search results" : "The boutique"}</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">{sp.q ? `“${sp.q}”` : "Shop all"}</h1>
        <div className="gold-rule mx-auto mt-5" />
      </header>
      <ProductListing {...res} basePath="/shop" params={{ q: sp.q, sort: sp.sort }} categories={cats.map((c) => ({ name: c.name, slug: c.slug }))} />
    </div>
  );
}
