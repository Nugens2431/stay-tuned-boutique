"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { useSiteConfig } from "./SiteConfig";
import { ProductConfigurator, type ConfiguratorProduct } from "./ProductConfigurator";
import { needsChoices } from "./OptionGroups";
import type { SizeChartTable } from "@/db/schema";
import { Price } from "@/components/site/Currency";

/** “Add to bag” / “Buy now” on product cards. Simple pieces go straight in; anything needing a size or option opens a quick view. */
export function CardActions({ product, sizeChart }: { product: ConfiguratorProduct; sizeChart: SizeChartTable | null }) {
  const { add, setDrawerOpen } = useCart();
  const router = useRouter();
  const site = useSiteConfig();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);

  if (product.isSoldOut) {
    return <p className="mt-3 border border-line py-2.5 text-center text-[11px] uppercase tracking-[0.16em] text-muted">Sold out</p>;
  }

  const go = (buyNow: boolean) => {
    if (needsChoices(product)) return setOpen(true);
    add({ productId: product.id, name: product.name, slug: product.slug, image: product.image, unitPrice: product.price, options: {}, quantity: 1 });
    if (buyNow) { setDrawerOpen(false); router.push("/checkout"); }
  };

  const btn = "min-h-10 px-2 py-2.5 text-[10px] font-medium uppercase tracking-[0.14em] transition sm:text-[11px]";
  return (
    <>
      {/* Phones: bag icon + full-width Buy now (two text buttons wrap in a 2-column grid). */}
      <div className="mt-3 grid grid-cols-[2.75rem_1fr] gap-1.5 sm:grid-cols-2">
        <button type="button" onClick={() => go(false)} aria-label={`Add ${product.name} to bag`} className={`${btn} grid place-items-center border border-deep text-deep hover:bg-deep hover:text-ivory`}>
          <ShoppingBag size={16} className="sm:hidden" /><span className="hidden sm:inline">Add to bag</span>
        </button>
        <button type="button" onClick={() => go(true)} className={`${btn} bg-deep text-ivory hover:bg-aqua-teal`}>Buy now</button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Choose options for ${product.name}`}>
          <div className="absolute inset-0 bg-rich/50 animate-fade-up [animation-duration:.3s]" onClick={() => setOpen(false)} />
          <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-ivory-light text-left sm:grid sm:grid-cols-[0.9fr_1.1fr]">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center bg-ivory-light/90 text-deep" aria-label="Close"><X size={20} /></button>
            <div className="relative hidden bg-ivory sm:block">
              {product.image && <Image src={product.image} alt={product.name} fill sizes="400px" className="object-cover" />}
            </div>
            <div className="overflow-y-auto p-5 sm:p-7">
              <div className="flex gap-4 sm:block">
                {product.image && <div className="relative h-24 w-[72px] shrink-0 bg-ivory sm:hidden"><Image src={product.image} alt="" fill sizes="72px" className="object-cover" /></div>}
                <div className="pr-8">
                  <h2 className="font-serif text-2xl leading-tight text-deep sm:text-3xl">{product.name}</h2>
                  <p className="mt-1.5 text-lg text-deep"><Price paise={product.price} /></p>
                  <Link href={`/product/${product.slug}`} className="mt-1 inline-block text-[11px] uppercase tracking-[0.16em] text-aqua-teal underline-offset-4 hover:underline">View full details</Link>
                </div>
              </div>
              <div className="mt-6">
                <ProductConfigurator compact product={product} whatsapp={site.whatsapp} sizeChart={sizeChart ?? site.sizeChart}
                  productUrl={`${site.siteUrl}/product/${product.slug}`} onAdded={() => setOpen(false)} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
