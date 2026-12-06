import Link from "next/link";
import { JsonLd } from "./JsonLd";
import { SITE_URL } from "@/lib/site";

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.18em] text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          {all.map((c, i) => (
            <li key={i} className="flex items-center gap-2">
              {c.href && i < all.length - 1 ? <Link href={c.href} className="hover:text-deep">{c.name}</Link> : <span className="text-deep">{c.name}</span>}
              {i < all.length - 1 && <span className="text-gold">/</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.href ? { item: SITE_URL + c.href } : {}) })),
      }} />
    </>
  );
}
