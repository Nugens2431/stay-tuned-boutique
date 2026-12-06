import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "./ProductCard";
import { SortSelect } from "./ListingControls";
import type { ProductWithImages } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export function ProductListing({ items, total, page, pages, basePath, params, categories, activeSlug }: {
  items: ProductWithImages[]; total: number; page: number; pages: number; basePath: string;
  params: Record<string, string | undefined>; categories: { name: string; slug: string }[]; activeSlug?: string;
}) {
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...params, page: p > 1 ? String(p) : undefined }).filter(([, v]) => v) as [string, string][]);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <>
      <div className="flex flex-col gap-5 border-y border-line py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          <Link href="/shop" className={cn("shrink-0 border px-4 py-2 text-[11px] uppercase tracking-[0.18em]", !activeSlug ? "border-deep bg-deep text-ivory" : "border-line text-deep hover:border-deep")}>All</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} className={cn("shrink-0 border px-4 py-2 text-[11px] uppercase tracking-[0.18em]", activeSlug === c.slug ? "border-deep bg-deep text-ivory" : "border-line text-deep hover:border-deep")}>{c.name}</Link>
          ))}
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-xs text-muted">{total} {total === 1 ? "piece" : "pieces"}</span>
          <Suspense><SortSelect /></Suspense>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-serif text-3xl text-deep">Nothing here yet</p>
          <p className="mt-3 text-sm text-muted">New pieces are on their way. Meanwhile, we can make something just for you.</p>
          <Link href="/custom-orders" className="btn-primary mt-8">Request a custom piece</Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
          {items.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-16 flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined}
              className={cn("grid h-10 w-10 place-items-center border text-sm", n === page ? "border-deep bg-deep text-ivory" : "border-line text-deep hover:border-deep")}>{n}</Link>
          ))}
        </nav>
      )}
    </>
  );
}
