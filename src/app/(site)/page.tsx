import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Scissors, Sparkles, Gem, Feather, ArrowRight } from "lucide-react";
import { HeroSlider } from "@/components/site/HeroSlider";
import { ProductCard } from "@/components/site/ProductCard";
import { SectionHeading } from "@/components/site/SectionHeading";
import { getStockedCategories, getProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { PromoBanner } from "@/components/site/PromoBanner";
import { Stars } from "@/components/site/Reviews";
import { getApprovedReviews, getReviewSummary } from "@/lib/reviews";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { absolute: s.seo.title }, description: s.seo.description, alternates: { canonical: "/" }, openGraph: { url: "/", title: s.seo.title, description: s.seo.description, images: [{ url: "/brand/og-default.jpg", width: 1200, height: 630, alt: "Stay Tuned Boutique, Madurai" }] }, twitter: { title: s.seo.title, description: s.seo.description } };
}

export default async function HomePage() {
  const [s, categories, featured, latest, reviewSummary, recentReviews] = await Promise.all([
    getSettings(), getStockedCategories(),
    getProducts({ featured: true, limit: 4 }),
    getProducts({ newArrivals: true, sort: "new", limit: 8 }),
    getReviewSummary().catch(() => ({ count: 0, average: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } })),
    getApprovedReviews({ limit: 12 }).catch(() => []),
  ]);
  const topReviews = recentReviews.filter((r) => r.rating >= 4).slice(0, 3);

  return (
    <>
      <HeroSlider slides={s.hero.slides} />

      {/* value props */}
      <section className="border-b border-line bg-ivory">
        <div className="container-x grid grid-cols-2 gap-y-6 py-8 lg:grid-cols-4">
          {[
            [Sparkles, "Handcrafted", "Finished by hand"],
            [Gem, "Premium quality", "Fabrics chosen with care"],
            [Feather, "Comfort first", "Easy, breathable fits"],
            [Scissors, "Made to measure", "Your size, your details"],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Scissors;
            return (
              <div key={t as string} className="flex items-center justify-center gap-3 px-2 text-center lg:justify-start lg:text-left">
                <I className="hidden shrink-0 text-gold sm:block" size={26} strokeWidth={1.2} />
                <div><p className="font-serif text-lg leading-tight text-deep">{t as string}</p><p className="text-xs text-muted">{d as string}</p></div>
              </div>
            );
          })}
        </div>
      </section>

      {/* collections */}
      {categories.length > 0 && (
        <section className="container-x py-20 lg:py-28">
          <SectionHeading eyebrow="Collections" title="Shop by collection" intro="From customised maxi dresses to celebration-ready Anarkalis — find your piece, or have it made for you." />
          <div className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-6 md:gap-6">
            {categories.slice(0, 5).map((c, idx) => (
              <Link key={c.id} href={`/collections/${c.slug}`}
                className={`group relative overflow-hidden bg-deep ${idx < 2 ? "md:col-span-3 aspect-[4/3]" : "md:col-span-2 aspect-[3/4]"} ${idx === 4 ? "col-span-2 md:col-span-2 aspect-[16/9] md:aspect-[3/4]" : ""}`}>
                {c.imageUrl && <Image src={c.imageUrl} alt={c.name} fill sizes="(min-width:768px) 40vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-rich/80 via-rich/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-ivory sm:p-7">
                  <h3 className="font-serif text-2xl text-ivory sm:text-3xl">{c.name}</h3>
                  <span className="mt-2 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-gold">Explore <ArrowRight size={13} className="transition group-hover:translate-x-1" /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {s.promos.filter((b) => b.enabled && b.title.trim() && b.placement === "after-collections").map((b, i) => <PromoBanner key={i} banner={b} />)}

      {/* featured */}
      {featured.items.length > 0 && (
        <section className="bg-ivory py-20 lg:py-28">
          <div className="container-x">
            <SectionHeading eyebrow="Loved by our clients" title="Featured pieces" />
            <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-7">
              {featured.items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* brand intro */}
      <section className="container-x grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
          <Image src={s.brandIntro.image} alt="Inside the Stay Tuned Boutique studio" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          <div className="absolute inset-5 border border-gold/60" />
        </div>
        <div>
          <p className="eyebrow">{s.brandIntro.eyebrow}</p>
          <h2 className="mt-4 text-4xl leading-[1.1] sm:text-5xl">{s.brandIntro.title}</h2>
          <div className="gold-rule mt-6" />
          <p className="mt-6 whitespace-pre-line text-[15px] leading-8 text-ink/80">{s.brandIntro.body}</p>
          <p className="mt-6 font-script text-4xl text-aqua-teal">Crafted for you</p>
          <Link href="/about" className="btn-outline mt-8">Our story</Link>
        </div>
      </section>

      {/* custom process */}
      <section className="bg-deep py-20 text-ivory lg:py-28">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-gold">Made to measure</p>
            <h2 className="mt-3 text-4xl text-ivory sm:text-5xl">How custom orders work</h2>
            <div className="mx-auto mt-5 h-px w-16 bg-gold" />
          </div>
          <ol className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Share your idea", "Pick a design from our collection or send us a reference photo."],
              ["Choose your details", "Pick your size, padding and zip — or share your measurements."],
              ["We stitch & finish", "Our tailors cut, stitch and hand-finish your outfit."],
              ["Ready for you", "Your finished piece, delivered for your occasion."],
            ].map(([t, d], i) => (
              <li key={t} className="border-t border-gold/40 pt-6">
                <span className="font-serif text-4xl italic text-gold">0{i + 1}</span>
                <h3 className="mt-3 text-2xl text-ivory">{t}</h3>
                <p className="mt-2 text-sm leading-6 text-ivory/70">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 text-center"><Link href="/custom-orders" className="btn-gold">Start a custom order</Link></div>
        </div>
      </section>

      {s.promos.filter((b) => b.enabled && b.title.trim() && b.placement === "before-latest").map((b, i) => <PromoBanner key={i} banner={b} />)}

      {/* latest */}
      {latest.items.length > 0 && (
        <section className="container-x py-20 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="Just in" title="Latest arrivals" align="left" />
            <Link href="/shop?sort=new" className="link-underline text-[12px] font-medium uppercase tracking-[0.2em] text-deep">View all</Link>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-7">
            {latest.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* testimonials — real, approved reviews first; admin testimonials as fallback */}
      {(() => {
        const items = topReviews.length
          ? topReviews.map((r) => ({ key: r.id, quote: r.body, name: r.name, location: r.city ?? "", rating: r.rating as number | null }))
          : s.testimonials.map((t) => ({ key: t.name, quote: t.quote, name: t.name, location: t.location ?? "", rating: null as number | null }));
        if (!items.length) return null;
        return (
          <section className="bg-mist/60 py-20 lg:py-24">
            <div className="container-x">
              <SectionHeading eyebrow="Kind words" title="From our clients" />
              {reviewSummary.count > 0 && (
                <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted"><Stars value={reviewSummary.average} /> {reviewSummary.average.toFixed(1)} from {reviewSummary.count} review{reviewSummary.count === 1 ? "" : "s"}</p>
              )}
              <div className="mt-12 grid gap-6 md:grid-cols-3">
                {items.slice(0, 3).map((t) => (
                  <figure key={t.key} className="flex flex-col bg-white p-8">
                    {t.rating && <Stars value={t.rating} size={15} className="mb-4" />}
                    <blockquote className="line-clamp-6 font-serif text-xl leading-relaxed text-deep">“{t.quote}”</blockquote>
                    <figcaption className="mt-auto pt-5 text-[11px] uppercase tracking-[0.2em] text-muted">{t.name}{t.location && ` · ${t.location}`}</figcaption>
                  </figure>
                ))}
              </div>
              <div className="mt-10 text-center"><Link href="/reviews" className="btn-outline">Read all reviews</Link></div>
            </div>
          </section>
        );
      })()}

      {/* CTA */}
      <section className="border-t border-line bg-ivory">
        <div className="container-x flex flex-col items-center gap-6 py-16 text-center">
          <p className="font-script text-4xl text-aqua-teal sm:text-5xl">Have something special in mind?</p>
          <p className="max-w-lg text-sm leading-6 text-muted">Tell us about your occasion, share a reference and we’ll create it for you.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/custom-orders" className="btn-primary">Enquire now</Link>
            <Link href="/contact" className="btn-outline">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
