import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductBySlug, getRelated } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductGallery } from "@/components/site/ProductGallery";
import { ProductConfigurator } from "@/components/site/ProductConfigurator";
import { ProductCard } from "@/components/site/ProductCard";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { RatingLine, ReviewList, ReviewSummaryCard } from "@/components/site/Reviews";
import { ReviewForm } from "@/components/site/ReviewForm";
import { getApprovedReviews, getReviewSummary } from "@/lib/reviews";
import { SITE_URL } from "@/lib/site";
import { formatINR } from "@/lib/utils";
import { toPublicProduct } from "@/lib/product-public";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 300;

const BRAND = " | Stay Tuned Boutique";
/** Keeps the full Google title within ~65 chars: drops truncated imports ("…"), then shortens the brand suffix. */
function productTitle(seoTitle: string | null, name: string): Metadata["title"] {
  const t = seoTitle && !seoTitle.endsWith("…") ? seoTitle : name;
  if ((t + BRAND).length <= 65) return t;
  return { absolute: (t + " | Stay Tuned").length <= 65 ? t + " | Stay Tuned" : t };
}
/** Admin's SEO description if set; otherwise price + sizes + summary, cut at a word boundary (≤158 chars). */
function productDescription(p: { seoDescription: string | null; shortDescription: string | null; description: string | null; price: number; sizes: string[] | null }) {
  if (p.seoDescription && p.seoDescription.length >= 70) return p.seoDescription;
  const sz = p.sizes?.length ? ` · Sizes ${p.sizes.length > 1 ? `${p.sizes[0]} to ${p.sizes[p.sizes.length - 1]}` : p.sizes[0]}` : "";
  const body = (p.seoDescription || p.shortDescription || p.description || "").replace(/\s+/g, " ").trim();
  const t = `₹${(p.price / 100).toLocaleString("en-IN")}${sz} · Customised to your size. ${body}`.trim();
  return t.length <= 158 ? t : t.slice(0, t.lastIndexOf(" ", 156)).replace(/[,·—\s]+$/, "") + "…";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const description = productDescription(p);
  return {
    title: productTitle(p.seoTitle, p.name),
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { type: "website", url: `/product/${p.slug}`, title: `${p.name} — ₹${(p.price / 100).toLocaleString("en-IN")}`, description,
      images: p.images.slice(0, 3).map((i) => ({ url: i.url, alt: i.alt ?? p.name })) },
    twitter: { card: "summary_large_image", title: p.name, description, images: p.images.slice(0, 1).map((i) => i.url) },
    other: {
      "product:price:amount": (p.price / 100).toFixed(2), "product:price:currency": "INR",
      "product:availability": p.isSoldOut ? "out of stock" : "in stock", "product:brand": "Stay Tuned Boutique",
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [p, s] = await Promise.all([getProductBySlug(slug), getSettings()]);
  if (!p) notFound();
  const [related, summary, reviews] = await Promise.all([getRelated(p.id, p.categoryId), getReviewSummary(p.id), getApprovedReviews({ productId: p.id, limit: 20 })]);
  const url = `${SITE_URL}/product/${p.slug}`;
  const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const details = (p.details ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const chart = p.sizeChart?.rows.length ? p.sizeChart : s.sizeChart.rows.length ? s.sizeChart : null;
  const acc = "flex cursor-pointer list-none items-center justify-between text-[12px] font-medium uppercase tracking-[0.2em] text-deep";

  return (
    <>
      <div className="container-x py-8 lg:py-12">
        <Breadcrumbs items={[
          ...(p.category ? [{ name: p.category.name, href: `/collections/${p.category.slug}` }] : [{ name: "Shop", href: "/shop" }]),
          { name: p.name },
        ]} />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div className="min-w-0 lg:sticky lg:top-28 lg:self-start"><ProductGallery images={p.images} name={p.name} /></div>
          <div className="min-w-0">
            {p.category && <p className="eyebrow">{p.category.name}</p>}
            <h1 className="mt-3 text-4xl leading-[1.08] sm:text-5xl">{p.name}</h1>
            {summary.count > 0 && <div className="mt-3"><RatingLine summary={summary} /></div>}
            <p className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl text-deep">{formatINR(p.price)}</span>
              {off > 0 && <><span className="text-sm text-muted line-through">{formatINR(p.compareAtPrice!)}</span><span className="bg-gold px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rich">{off}% off</span></>}
              {p.isSoldOut && <span className="bg-rich px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-ivory">Sold out</span>}
            </p>
            {p.shortDescription && <p className="mt-5 text-[15px] leading-7 text-ink/80">{p.shortDescription}</p>}

            {p.description && (
              <section className="mt-7 border-t border-line pt-6" aria-labelledby="desc-h">
                <h2 id="desc-h" className="text-[12px] font-medium uppercase tracking-[0.2em] text-deep">Description</h2>
                <div className="prose-stb mt-3 whitespace-pre-line">{p.description}</div>
              </section>
            )}

            <div className="mt-8">
              <ProductConfigurator whatsapp={s.contact.whatsapp} productUrl={url} sizeChart={chart} product={toPublicProduct(p)} />
            </div>

            <div className="mt-10 divide-y divide-line border-y border-line">
              {details.length > 0 && (
                <details className="group py-5">
                  <summary className={acc}>Details &amp; care <span className="text-gold transition group-open:rotate-45">+</span></summary>
                  <ul className="mt-4 space-y-2 text-sm text-ink/80">{details.map((d) => <li key={d} className="flex gap-3"><span className="mt-2.5 h-px w-3 shrink-0 bg-gold" />{d}</li>)}</ul>
                </details>
              )}
              <details className="group py-5">
                <summary className={acc}>Shipping &amp; returns <span className="text-gold transition group-open:rotate-45">+</span></summary>
                <p className="mt-4 text-sm leading-6 text-ink/80">
                  {s.shipping.note && <>{s.shipping.note} </>}
                  Read our <Link href="/policies/shipping" className="underline">shipping</Link>, <Link href="/policies/refund" className="underline">refund</Link> and <Link href="/policies/exchange" className="underline">exchange</Link> policies.
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>

      <section id="reviews" className="scroll-mt-28 border-t border-line py-16 lg:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[340px_1fr] lg:gap-16">
          <div>
            <h2 className="text-4xl">Reviews</h2>
            <div className="gold-rule mt-5" />
            <div className="mt-8"><ReviewSummaryCard summary={summary} /></div>
          </div>
          <div>
            <ReviewList reviews={reviews} />
            <details className={reviews.length ? "mt-10" : ""}>
              <summary className="btn-outline cursor-pointer list-none">Write a review</summary>
              <div className="mt-8"><ReviewForm productSlug={p.slug} productName={p.name} /></div>
            </details>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line bg-ivory py-16 lg:py-20">
          <div className="container-x">
            <h2 className="text-center text-4xl">You may also love</h2>
            <div className="gold-rule mx-auto mt-5" />
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-7">
              {related.map((r) => <ProductCard key={r.id} product={r} />)}
            </div>
          </div>
        </section>
      )}

      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku ?? p.id, url,
        description: p.shortDescription || p.description || undefined,
        image: p.images.map((i) => (i.url.startsWith("http") ? i.url : SITE_URL + i.url)),
        brand: { "@type": "Brand", name: "Stay Tuned Boutique" },
        ...(p.colors.length ? { color: p.colors.join(", ") } : {}),
        ...(p.fabric ? { material: p.fabric } : {}),
        ...(p.sizes.length ? { size: p.sizes } : {}),
        audience: { "@type": "PeopleAudience", suggestedGender: "female" },
        ...(p.category ? { category: p.category.name } : {}),
        ...(summary.count ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average, reviewCount: summary.count, bestRating: 5, worstRating: 1 },
          review: reviews.slice(0, 5).map((r) => ({
            "@type": "Review", author: { "@type": "Person", name: r.name }, datePublished: r.createdAt.toISOString().slice(0, 10),
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 }, ...(r.title ? { name: r.title } : {}), reviewBody: r.body,
          })),
        } : {}),
        offers: {
          "@type": "Offer", url, priceCurrency: "INR", price: (p.price / 100).toFixed(2),
          availability: p.isSoldOut ? "https://schema.org/OutOfStock" : p.madeToOrder ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          priceValidUntil: `${new Date().getFullYear() + 1}-12-31`,
          seller: { "@id": `${SITE_URL}/#store` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: (s.shipping.flatRate / 100).toFixed(2), currency: "INR" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 2, unitCode: "DAY" },
              transitTime: { "@type": "QuantitativeValue", minValue: 3, maxValue: 5, unitCode: "DAY" },
            },
          },
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy", applicableCountry: "IN",
            returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
          },
        },
      }} />
    </>
  );
}
