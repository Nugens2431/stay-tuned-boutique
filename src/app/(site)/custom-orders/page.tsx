import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";

export const metadata: Metadata = {
  title: "Custom Stitching & Made-to-Measure Orders",
  description: "Get kurtis, Anarkalis and traditional outfits custom-stitched to your measurements. Share your design, reference images and occasion with Stay Tuned Boutique.",
  alternates: { canonical: "/custom-orders" },
};

export default async function CustomOrdersPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product: slug } = await searchParams;
  const product = slug ? await db.query.products.findFirst({ where: eq(schema.products.slug, slug), columns: { name: true, slug: true } }) : undefined;
  return (
    <div className="container-x py-10 lg:py-14">
      <Breadcrumbs items={[{ name: "Custom orders" }]} />
      <header className="mx-auto max-w-2xl py-10 text-center lg:py-14">
        <p className="eyebrow">Made to measure</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">Your design, our craft</h1>
        <div className="gold-rule mx-auto mt-5" />
        <p className="mt-5 text-[15px] leading-7 text-muted">Tell us what you’re dreaming of — a maxi dress, a reference photo, an occasion, a colour. We’ll get in touch to finalise the design, fabric and measurements, then share a quote.</p>
      </header>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <aside className="space-y-8">
          {[
            ["Consultation", "We get in touch to understand your design and help you choose the right fabric."],
            ["Quote & confirmation", "You receive a clear quote and timeline before anything is stitched."],
            ["Measurements", "Share them online with our guide, or visit us for a fitting."],
            ["Stitching & delivery", "Timelines depend on the design and detailing — we confirm yours before we begin."],
          ].map(([t, d], i) => (
            <div key={t} className="flex gap-5 border-t border-gold/50 pt-5">
              <span className="font-serif text-3xl italic text-gold">0{i + 1}</span>
              <div><h2 className="text-2xl">{t}</h2><p className="mt-1 text-sm leading-6 text-muted">{d}</p></div>
            </div>
          ))}
        </aside>
        <div className="border border-line bg-white p-6 sm:p-10">
          <EnquiryForm variant="custom_order" productSlug={product?.slug} productName={product?.name} />
        </div>
      </div>
    </div>
  );
}
