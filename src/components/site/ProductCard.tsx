import Link from "next/link";
import Image from "next/image";
import { toPublicProduct } from "@/lib/product-public";
import { CardActions } from "./CardActions";
import type { CustomOptionGroup, SizeChartTable } from "@/db/schema";
import { Price } from "@/components/site/Currency";

export type CardProduct = {
  id: string; name: string; slug: string; price: number; compareAtPrice: number | null; madeToOrder: boolean; isSoldOut: boolean; leadTimeDays: number | null;
  sizes: string[]; soldOutSizes: string[]; customOptions: CustomOptionGroup[]; allowCustomMeasurements: boolean; allowNote: boolean;
  sizeChart: SizeChartTable | null; images: { url: string; alt: string | null }[];
};

export function ProductCard({ product, priority }: { product: CardProduct; priority?: boolean }) {
  const [a, b] = product.images;
  const off = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const soldOut = product.isSoldOut;
  return (
    <div className="flex h-full flex-col">
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden bg-ivory">
        {a ? (
          <>
            <Image src={a.url} alt={a.alt || product.name} fill priority={priority} sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw"
              className="object-cover transition duration-700 ease-[var(--ease-luxe)] group-hover:scale-[1.04]" />
            {b && <Image src={b.url} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover opacity-0 transition duration-700 group-hover:opacity-100" />}
          </>
        ) : <div className="grid h-full place-items-center font-serif text-deep/40">Stay Tuned</div>}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {off > 0 && <span className="bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-rich">{off}% off</span>}
          {product.madeToOrder && product.leadTimeDays ? <span className="bg-ivory-light/95 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-deep">Made to order</span> : null}
          {soldOut && <span className="bg-rich px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-ivory">Sold out</span>}
        </div>
      </div>
      <div className="pt-4 text-center">
        <h3 className="font-serif text-lg leading-snug text-deep transition group-hover:text-aqua-teal sm:text-xl">{product.name}</h3>
        <p className="mt-1.5 text-sm text-ink">
          <span className="font-medium"><Price paise={product.price} /></span>
          {off > 0 && <span className="ml-2 text-muted line-through"><Price paise={product.compareAtPrice!} /></span>}
        </p>
      </div>
    </Link>
    <div className="mt-auto"><CardActions product={toPublicProduct(product)} sizeChart={product.sizeChart?.rows.length ? product.sizeChart : null} /></div>
    </div>
  );
}
