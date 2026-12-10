import Link from "next/link";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { BadgeCheck } from "lucide-react";
import { db, schema } from "@/db";
import { REVIEW_STATUSES } from "@/db/schema";
import { PageHeader, Badge, Tabs, SearchBox, Pager, Empty, Card } from "@/components/admin/ui";
import { ReviewRowActions, ManualReviewForm, ReplyForm } from "@/components/admin/ReviewAdmin";
import { Stars } from "@/components/site/Reviews";
import { SOURCE_LABEL } from "@/lib/reviews";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Reviews" };
const PER = 20;

export default async function ReviewsAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const r = schema.reviews;
  const where: SQL[] = [];
  if (sp.status && (REVIEW_STATUSES as readonly string[]).includes(sp.status)) where.push(eq(r.status, sp.status as "pending"));
  if (sp.q) where.push(or(ilike(r.name, `%${sp.q}%`), ilike(r.body, `%${sp.q}%`))!);
  const page = Math.max(1, Number(sp.page) || 1);
  const cond = where.length ? and(...where) : undefined;
  const [rows, [{ n }], counts, products] = await Promise.all([
    db.query.reviews.findMany({ where: cond, orderBy: [desc(r.createdAt)], limit: PER, offset: (page - 1) * PER, with: { product: { columns: { name: true, slug: true } } } }),
    db.select({ n: sql<number>`count(*)::int` }).from(r).where(cond),
    db.select({ s: r.status, n: sql<number>`count(*)::int` }).from(r).groupBy(r.status),
    db.query.products.findMany({ columns: { id: true, name: true }, orderBy: [asc(schema.products.name)] }),
  ]);
  const tab = (k: string, l: string) => ({ key: k, label: l, href: k === "all" ? "/admin/reviews" : `/admin/reviews?status=${k}`, count: k === "all" ? counts.reduce((a, x) => a + x.n, 0) : counts.find((x) => x.s === k)?.n ?? 0 });

  return (
    <>
      <PageHeader title="Reviews" description="Approve website reviews before they go live, reply to customers, and add real reviews you received on WhatsApp, Instagram or Google." />
      <div className="grid gap-8 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <Tabs active={sp.status ?? "all"} items={[tab("all", "All"), tab("pending", "Pending"), tab("approved", "Published"), tab("hidden", "Hidden")]} />
          <SearchBox placeholder="Search name or review…" defaultValue={sp.q} hidden={{ status: sp.status }} />
          {rows.length === 0 ? <div className="rounded-lg border border-line bg-white"><Empty title="No reviews yet" /></div> : (
            <ul className="space-y-3">
              {rows.map((x) => (
                <li key={x.id} className={`rounded-lg border bg-white p-5 ${x.status === "pending" ? "border-amber-200" : "border-line"}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Stars value={x.rating} size={15} />
                    <span className="font-medium text-deep">{x.name}</span>
                    {x.city && <span className="text-sm text-muted">{x.city}</span>}
                    {x.verified && <span className="inline-flex items-center gap-1 text-xs text-aqua-teal"><BadgeCheck size={14} /> Verified buyer</span>}
                    <Badge value={x.status} />
                    {x.featured && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[11px] font-medium text-rich">Featured on homepage</span>}
                  </div>
                  {x.title && <p className="mt-3 font-medium text-deep">{x.title}</p>}
                  <p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink/80">{x.body}</p>
                  <p className="mt-3 text-xs text-muted">
                    {SOURCE_LABEL[x.source]} · {formatDateTime(x.createdAt)}{x.phone && ` · ${x.phone}`}
                    {x.product && <> · <Link href={`/product/${x.product.slug}`} target="_blank" className="hover:underline">{x.product.name}</Link></>}
                  </p>
                  <ReplyForm id={x.id} reply={x.reply} />
                  <ReviewRowActions id={x.id} status={x.status} featured={x.featured} />
                </li>
              ))}
            </ul>
          )}
          <Pager page={page} pages={Math.ceil(n / PER)} href={(p) => `/admin/reviews?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.status && { status: sp.status }), page: String(p) })}`} />
        </div>
        <div>
          <Card title="Add a review you received">
            <p className="mb-4 text-sm text-muted">Paste a real review from WhatsApp, Instagram, Google or in store. It’s published straight away.</p>
            <ManualReviewForm products={products} />
          </Card>
        </div>
      </div>
    </>
  );
}
