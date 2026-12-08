"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroSlide } from "@/lib/settings";
import { cn } from "@/lib/utils";

/**
 * Split hero: copy on the left, the full model on the right (portrait frame, never cropped at the chest,
 * never covered by text). On mobile the photo sits on top and the copy below.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [slides.length, paused]);
  if (!slides.length) return null;
  const go = (d: number) => setI((v) => (v + d + slides.length) % slides.length);

  return (
    <section className="relative overflow-hidden bg-deep" aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* soft brand glow */}
      <div aria-hidden className="pointer-events-none absolute -left-40 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-aqua-teal/25 blur-3xl" />

      <div className="relative grid">
        {slides.map((s, idx) => {
          const on = idx === i;
          return (
            <div key={idx} aria-hidden={!on}
              className={cn("col-start-1 row-start-1 transition-opacity duration-[1000ms]", on ? "z-10 opacity-100" : "pointer-events-none opacity-0")}>
              <div className="container-x grid items-center gap-8 pb-14 pt-0 lg:min-h-[min(80svh,780px)] lg:grid-cols-[1fr_auto] lg:gap-16 lg:py-12">
                {/* photo */}
                <div className="relative order-1 px-6 pt-8 sm:px-0 lg:order-2 lg:pt-0">
                  <div aria-hidden className="absolute -bottom-4 -right-4 hidden h-full w-full border border-gold/60 lg:block" />
                  <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden bg-rich sm:max-w-[400px] lg:h-[min(68svh,660px)] lg:w-auto lg:max-w-none">
                    <Image src={s.image} alt={s.imageAlt || s.title} fill priority={idx === 0} sizes="(min-width:1024px) 500px, 100vw"
                      className={cn("object-cover object-top transition-transform duration-[7000ms] ease-out", on ? "scale-[1.03]" : "scale-100")} />
                  </div>
                </div>

                {/* copy */}
                <div className={cn("order-2 max-w-xl text-ivory lg:order-1", on && "animate-fade-up")}>
                  <p className="text-[11px] font-medium uppercase tracking-[0.36em] text-gold">{s.eyebrow}</p>
                  {idx === 0
                    ? <h1 className="mt-4 text-4xl leading-[1.05] text-ivory sm:text-5xl lg:text-6xl xl:text-7xl">{s.title}</h1>
                    : <p className="mt-4 font-serif text-4xl leading-[1.05] text-ivory sm:text-5xl lg:text-6xl xl:text-7xl">{s.title}</p>}
                  <div className="mt-6 h-px w-20 bg-gold" />
                  <p className="mt-6 max-w-md text-base leading-7 text-ivory/85">{s.subtitle}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link href={s.ctaHref} className="btn-gold" tabIndex={on ? 0 : -1}>{s.ctaLabel}</Link>
                    {s.ctaHref === "/custom-orders"
                      ? <Link href="/shop" className="btn-ghost-light" tabIndex={on ? 0 : -1}>Shop all</Link>
                      : <Link href="/custom-orders" className="btn-ghost-light" tabIndex={on ? 0 : -1}>Custom orders</Link>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <div className="container-x relative z-20 -mt-8 flex items-center gap-4 pb-8 lg:absolute lg:inset-x-0 lg:bottom-10 lg:mt-0 lg:pb-0">
          <button type="button" onClick={() => go(-1)} className="grid h-9 w-9 place-items-center border border-ivory/30 text-ivory transition hover:border-gold hover:text-gold" aria-label="Previous slide"><ChevronLeft size={16} /></button>
          <div className="flex gap-2.5">
            {slides.map((_, idx) => (
              <button key={idx} type="button" onClick={() => setI(idx)} aria-label={`Show slide ${idx + 1}`} aria-current={idx === i}
                className={cn("h-[2px] transition-all duration-500", idx === i ? "w-12 bg-gold" : "w-6 bg-ivory/40 hover:bg-ivory/70")} />
            ))}
          </div>
          <button type="button" onClick={() => go(1)} className="grid h-9 w-9 place-items-center border border-ivory/30 text-ivory transition hover:border-gold hover:text-gold" aria-label="Next slide"><ChevronRight size={16} /></button>
        </div>
      )}
    </section>
  );
}
