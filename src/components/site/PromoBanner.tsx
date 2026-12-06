import Image from "next/image";
import Link from "next/link";
import type { PromoBanner as Banner } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Split image/text promotional banner — managed in Admin → Website content → Banners. */
export function PromoBanner({ banner: b }: { banner: Banner }) {
  const dark = b.theme === "dark";
  return (
    <section className="container-x py-6 lg:py-10" aria-label={b.title}>
      <div className={cn("grid overflow-hidden md:grid-cols-[1fr_1.1fr]", dark ? "bg-deep text-ivory" : "border border-line bg-ivory text-deep")}>
        <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[380px]">
          {b.image && <Image src={b.image} alt="" fill sizes="(min-width:768px) 45vw, 100vw" className="object-cover object-[50%_25%]" />}
        </div>
        <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
          {b.eyebrow && <p className={cn("text-[11px] font-medium uppercase tracking-[0.32em]", dark ? "text-gold" : "text-aqua-teal")}>{b.eyebrow}</p>}
          <h2 className={cn("mt-3 text-4xl leading-[1.08] sm:text-5xl", dark ? "text-ivory" : "text-deep")}>{b.title}</h2>
          <div className="mt-5 h-px w-16 bg-gold" />
          {b.subtitle && <p className={cn("mt-5 max-w-md text-[15px] leading-7", dark ? "text-ivory/80" : "text-ink/75")}>{b.subtitle}</p>}
          {b.ctaLabel && b.ctaHref && <Link href={b.ctaHref} className={cn("mt-8 self-start", dark ? "btn-gold" : "btn-primary")}>{b.ctaLabel}</Link>}
        </div>
      </div>
    </section>
  );
}
