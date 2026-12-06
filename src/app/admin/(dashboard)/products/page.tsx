import Link from "next/link";
import Image from "next/image";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { PageHeader, Table, Badge, Tabs, SearchBox, Pager, Empty, btnPrimary } from "@/components/admin/ui";
import { formatINR } from "@/lib/utils";
import { toggleSoldOut } from "@/app/admin/actions/products";

export const metadata = { title: "Products" };
const PER = 20;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const p = schema.products;
  const where: SQL[] = [];
  if (sp.status && ["active", "draft", "archived"].includes(sp.status)) where.push(eq(p.status, sp.status as "active"));
  if (sp.q) where.push(or(ilike(p.name, `%${sp.q}%`), ilike(p.sku, `%${sp.q}%`))!);
  const page = Math.max(1, Number(sp.page) || 1);
  const cond = where.length ? and(...where) : undefined;

  const [rows, [{ n }], counts] = await Promise.all([
    db.query.products.findMany({ where: cond, orderBy: [desc(p.updatedAt)], limit: PER, offset: (page - 1) * PER,
      with: { category: { columns: { name: true } }, images: { orderBy: [asc(schema.productImages.sortOrder)], limit: 1 } } }),
    db.select({ n: sql<number>`count(*)::int` }).from(p).where(cond),
    db.select({ status: p.status, n: sql<number>`count(*)::int` }).from(p).groupBy(p.status),
  ]);
  const c = (s: string) => counts.find((x) => x.status === s)?.n ?? 0;
  const all = counts.reduce((s, x) => s + x.n, 0);
  const href = (pg: number) => `/admin/products?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.status && { status: sp.status }), page: String(pg) })}`;

  return (
    <>
      <PageHeader title="Products" description="Add, edit and organise your catalogue." actions={<Link href="/admin/products/new" className={btnPrimary}><Plus size={16} /> Add product</Link>} />
      <Tabs active={sp.status ?? "all"} items={[
        { key: "all", label: "All", href: "/admin/products", count: all },
        { key: "active", label: "Active", href: "/admin/products?status=active", count: c("active") },
        { key: "draft", label: "Drafts", href: "/admin/products?status=draft", count: c("draft") },
        { key: "archived", label: "Archived", href: "/admin/products?status=archived", count: c("archived") },
      ]} />
      <SearchBox placeholder="Search by name or SKU…" defaultValue={sp.q} hidden={{ status: sp.status }} />
      {rows.length === 0 ? <div className="rounded-lg border border-line bg-white"><Empty title="No products found"><Link href="/admin/products/new" className="text-aqua-teal underline">Add your first product</Link></Empty></div> : (
        <Table head={["", "Product", "Category", "Price", "Availability", "Status"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-ivory/40">
              <td className="w-16 px-4 py-3"><div className="relative h-14 w-11 overflow-hidden rounded bg-ivory">{r.images[0] && <Image src={r.images[0].url} alt="" fill sizes="44px" className="object-cover" />}</div></td>
              <td className="px-4 py-3"><Link href={`/admin/products/${r.id}`} className="font-medium text-deep hover:underline">{r.name}</Link>
                <div className="mt-0.5 flex gap-2 text-xs text-muted">{r.sku && <span>{r.sku}</span>}{r.isFeatured && <span className="text-gold-dark">★ Featured</span>}</div></td>
              <td className="px-4 py-3 text-muted">{r.category?.name ?? "—"}</td>
              <td className="px-4 py-3">{r.price > 0 ? formatINR(r.price) : <span className="text-xs font-medium text-danger">Price needed</span>}</td>
              <td className="px-4 py-3">
                <form action={toggleSoldOut}><input type="hidden" name="id" value={r.id} />
                  <button className={r.isSoldOut ? "rounded-full bg-danger/10 px-2.5 py-0.5 text-[11px] font-medium text-danger ring-1 ring-danger/30" : "rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-200"} title="Click to toggle">
                    {r.isSoldOut ? "Sold out" : "Available"}</button></form>
                {r.soldOutSizes.length > 0 && !r.isSoldOut && <p className="mt-1 text-[11px] text-muted">Sold out: {r.soldOutSizes.join(", ")}</p>}
              </td>
              <td className="px-4 py-3"><Badge value={r.status} /></td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} pages={Math.ceil(n / PER)} href={href} />
    </>
  );
}
