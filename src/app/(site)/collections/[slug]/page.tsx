import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStockedCategories as getCategories, getCategoryBySlug, getProducts, type SortKey } from "@/lib/catalog";
import { ProductListing } from "@/components/site/ProductListing";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string; page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategoryBySlug((await params).slug);
  if (!c) return {};
  const { total } = await getProducts({ categoryId: c.id, limit: 1 });
  const base = (c.seoDescription || c.description || "").trim();
  const description = base.length >= 70 ? base
    : `${base ? base.replace(/\.?$/, ". ") : ""}Shop ${c.name.toLowerCase()} at Stay Tuned Boutique, Madurai — handcrafted and customised to your size, XXXS to 5XL.`.slice(0, 160);
  return {
    title: c.seoTitle || `${c.name} for Women`,
    description,
    ...(total ? {} : { robots: { index: false, follow: true } }), // no thin, empty pages in Google
    alternates: { canonical: `/collections/${c.slug}` },
    openGraph: c.imageUrl ? { images: [c.imageUrl] } : undefined,
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cat = await getCategoryBySlug(slug);
  if (!cat) notFound();
  const [cats, res] = await Promise.all([getCategories(), getProducts({ categoryId: cat.id, sort: (sp.sort as SortKey) ?? "featured", page: Number(sp.page) || 1 })]);
  return (
    <div className="container-x py-10 lg:py-14">
      <Breadcrumbs items={[{ name: "Collections", href: "/collections" }, { name: cat.name }]} />
      <header className="mx-auto max-w-2xl py-10 text-center lg:py-14">
        <p className="eyebrow">Collection</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">{cat.name}</h1>
        <div className="gold-rule mx-auto mt-5" />
        {cat.description && <p className="mt-5 text-[15px] leading-7 text-muted">{cat.description}</p>}
      </header>
      <ProductListing {...res} basePath={`/collections/${slug}`} params={{ sort: sp.sort }} categories={cats.map((c) => ({ name: c.name, slug: c.slug }))} activeSlug={slug} />
    </div>
  );
}
