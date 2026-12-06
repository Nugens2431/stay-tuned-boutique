import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getStockedCategories as getCategories } from "@/lib/catalog";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";

export const metadata: Metadata = {
  title: "Collections",
  description: "Explore Stay Tuned Boutique collections — kurtis, Anarkalis, embroidered dresses, traditional outfits and custom wear.",
  alternates: { canonical: "/collections" },
};
export const revalidate = 300;

export default async function CollectionsPage() {
  const cats = await getCategories();
  return (
    <div className="container-x py-10 lg:py-14">
      <Breadcrumbs items={[{ name: "Collections" }]} />
      <header className="py-10 text-center lg:py-14">
        <p className="eyebrow">Curated for every occasion</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">Our collections</h1>
        <div className="gold-rule mx-auto mt-5" />
      </header>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <Link key={c.id} href={`/collections/${c.slug}`} className="group block">
            <div className="relative aspect-[4/5] overflow-hidden bg-deep">
              {c.imageUrl && <Image src={c.imageUrl} alt={c.name} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />}
              <div className="absolute inset-4 border border-ivory/40 transition group-hover:border-gold" />
            </div>
            <h2 className="mt-5 text-3xl">{c.name}</h2>
            {c.description && <p className="mt-2 text-sm leading-6 text-muted">{c.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
