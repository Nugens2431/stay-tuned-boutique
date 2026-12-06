"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  if (!images.length) return <div className="aspect-[3/4] bg-ivory" />;

  const go = (i: number) => {
    setActive(i);
    strip.current?.children[i]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  return (
    <div className="flex flex-col-reverse gap-4 lg:flex-row">
      {images.length > 1 && (
        <div className="scrollbar-none flex gap-3 overflow-x-auto lg:w-20 lg:flex-col">
          {images.map((img, i) => (
            <button key={img.url} onClick={() => go(i)} aria-label={`View image ${i + 1}`}
              className={cn("relative aspect-[3/4] w-16 shrink-0 overflow-hidden border transition lg:w-full", i === active ? "border-deep" : "border-transparent opacity-60 hover:opacity-100")}>
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div ref={strip} className="scrollbar-none flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          if (i !== active) setActive(i);
        }}>
        {images.map((img, i) => (
          <div key={img.url} className="relative aspect-[3/4] w-full shrink-0 snap-center bg-ivory">
            <Image src={img.url} alt={img.alt || `${name} — image ${i + 1}`} fill priority={i === 0} sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
        ))}
      </div>
    </div>
  );
}
