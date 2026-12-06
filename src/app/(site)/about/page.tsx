import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { about } = await getSettings();
  return {
    title: "About Us",
    description: about.intro.split("\n")[0].slice(0, 158),
    alternates: { canonical: "/about" },
    openGraph: { url: "/about", images: about.image ? [about.image] : undefined },
  };
}

export default async function AboutPage() {
  const { about: a } = await getSettings();
  return (
    <>
      <div className="container-x py-10 lg:py-14">
        <Breadcrumbs items={[{ name: "About" }]} />
        <header className="mx-auto max-w-3xl py-10 text-center lg:py-16">
          <p className="eyebrow">{a.eyebrow}</p>
          <h1 className="mt-3 text-5xl leading-[1.05] sm:text-6xl">{a.title}</h1>
          <div className="gold-rule mx-auto mt-6" />
        </header>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative aspect-[4/5] bg-ivory">
            {a.image && <Image src={a.image} alt="Stay Tuned Boutique" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />}
            <div className="absolute inset-5 border border-gold/60" />
          </div>
          <div>
            {a.intro.split(/\n\s*\n/).map((p, i) => <p key={i} className="mb-5 text-[16px] leading-8 text-ink/85">{p}</p>)}
            <p className="mt-6 font-script text-4xl text-aqua-teal">Crafted for you</p>
          </div>
        </div>
      </div>
      {a.pillars.length > 0 && (
        <section className="mt-16 bg-deep py-20 text-ivory">
          <div className="container-x">
            <h2 className="text-center text-4xl text-ivory">Our promise</h2>
            <div className="mx-auto mt-5 h-px w-16 bg-gold" />
            <div className={`mt-14 grid gap-10 sm:grid-cols-2 ${a.pillars.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              {a.pillars.map((p) => (
                <div key={p.title} className="border-t border-gold/40 pt-6">
                  <h3 className="text-3xl text-ivory">{p.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-ivory/70">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {a.pricing && (
        <section className="container-x max-w-3xl py-20 text-center">
          <p className="eyebrow">Pricing &amp; kits</p>
          <p className="mt-5 font-serif text-2xl leading-relaxed text-deep sm:text-3xl">{a.pricing}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3"><Link href="/shop" className="btn-primary">Shop the boutique</Link><Link href="/custom-orders" className="btn-outline">Customise a piece</Link></div>
        </section>
      )}
    </>
  );
}
