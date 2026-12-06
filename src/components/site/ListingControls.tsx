"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect() {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  return (
    <label className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-muted">
      Sort
      <select defaultValue={params.get("sort") ?? "featured"} className="border border-line bg-white px-3 py-2 text-xs normal-case tracking-normal text-ink"
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          p.set("sort", e.target.value); p.delete("page");
          router.push(`${pathname}?${p.toString()}`, { scroll: false });
        }}>
        <option value="featured">Featured</option>
        <option value="new">Newest</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </select>
    </label>
  );
}
