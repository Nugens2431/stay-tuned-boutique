"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { HeroSlide } from "@/lib/settings";
import { cn } from "@/lib/utils";

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [slides.length]);
  if (!slides.length) return null;

  return (
    <section className="relative h-[78svh] min-h-[520px] overflow-hidden bg-deep" aria-roledescription="carousel" aria-label="Featured">
      {slides.map((s, idx) => (
        <div key={idx} className={cn("absolute inset-0 transition-opacity duration-[1200ms]", idx === i ? "opacity-100" : "opacity-0")} aria-hidden={idx !== i}>
          <Image src={s.image} alt="" fill priority={idx === 0} sizes="100vw" className={cn("object-cover object-[50%_30%] transition-transform duration-[7000ms] ease-out", idx === i ? "scale-105" : "scale-100")} />
          <div className="absolute inset-0 bg-gradient-to-r from-rich/85 via-deep/55 to-transparent" />
          <div className="container-x relative flex h-full items-center">
            <div className={cn("max-w-xl text-ivory", idx === i && "animate-fade-up")}>
              <p className="text-[11px] font-medium uppercase tracking-[0.36em] text-gold">{s.eyebrow}</p>
              {idx === 0 ? <h1 className="mt-5 text-5xl leading-[1.02] text-ivory sm:text-6xl lg:text-7xl">{s.title}</h1>
                : <p className="mt-5 font-serif text-5xl leading-[1.02] text-ivory sm:text-6xl lg:text-7xl">{s.title}</p>}
              <div className="mt-6 h-px w-20 bg-gold" />
              <p className="mt-6 max-w-md text-base leading-7 text-ivory/85">{s.subtitle}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={s.ctaHref} className="btn-gold" tabIndex={idx === i ? 0 : -1}>{s.ctaLabel}</Link>
                {s.ctaHref === "/custom-orders" ? <Link href="/shop" className="btn-ghost-light" tabIndex={idx === i ? 0 : -1}>Shop all</Link> : <Link href="/custom-orders" className="btn-ghost-light" tabIndex={idx === i ? 0 : -1}>Custom stitching</Link>}
              </div>
            </div>
          </div>
        </div>
      ))}
      {slides.length > 1 && (
        <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-3">
          {slides.map((_, idx) => (
            <button key={idx} onClick={() => setI(idx)} aria-label={`Show slide ${idx + 1}`}
              className={cn("h-[2px] transition-all duration-500", idx === i ? "w-12 bg-gold" : "w-6 bg-ivory/50")} />
          ))}
        </div>
      )}
    </section>
  );
}
