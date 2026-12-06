import Link from "next/link";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { IndianRupee, ShoppingBag, MessageSquare, Users } from "lucide-react";
import { db, schema } from "@/db";
import { Card, StatCard, Badge, PageHeader, Empty } from "@/components/admin/ui";
import { formatINR, formatDateTime, orderNumber } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const since30 = new Date(Date.now() - 30 * 864e5);
  const since14 = new Date(Date.now() - 13 * 864e5); since14.setHours(0, 0, 0, 0);
  const o = schema.orders;

  const [[rev], [ord], [enq], [cust], daily, recent, newEnq, lowStock] = await Promise.all([
    db.select({ v: sql<number>`coalesce(sum(${o.total}),0)::int` }).from(o).where(and(eq(o.paymentStatus, "paid"), gte(o.createdAt, since30))),
    db.select({ v: sql<number>`count(*)::int` }).from(o).where(and(eq(o.paymentStatus, "paid"), gte(o.createdAt, since30))),
    db.select({ v: sql<number>`count(*)::int` }).from(schema.enquiries).where(eq(schema.enquiries.status, "new")),
    db.select({ v: sql<number>`count(*)::int` }).from(schema.customers),
    db.select({ day: sql<string>`to_char(date_trunc('day', ${o.createdAt} at time zone 'Asia/Kolkata'), 'YYYY-MM-DD')`, total: sql<number>`sum(${o.total})::int` })
      .from(o).where(and(eq(o.paymentStatus, "paid"), gte(o.createdAt, since14))).groupBy(sql`1`),
    db.query.orders.findMany({ orderBy: [desc(o.createdAt)], limit: 6 }),
    db.query.enquiries.findMany({ where: eq(schema.enquiries.status, "new"), orderBy: [desc(schema.enquiries.createdAt)], limit: 5 }),
    db.query.products.findMany({ where: and(eq(schema.products.status, "active"), eq(schema.products.madeToOrder, false), lte(schema.products.stock, 3)), limit: 6, orderBy: [schema.products.stock] }),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since14.getTime() + i * 864e5);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
    return { key, label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), total: daily.find((x) => x.day === key)?.total ?? 0 };
  });
  const max = Math.max(1, ...days.map((d) => d.total));

  return (
    <>
      <PageHeader title="Dashboard" description="Your boutique at a glance — last 30 days." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={formatINR(rev.v)} hint="Paid orders, 30 days" icon={<IndianRupee size={18} />} />
        <StatCard label="Orders" value={String(ord.v)} hint="Paid orders, 30 days" icon={<ShoppingBag size={18} />} />
        <StatCard label="New enquiries" value={String(enq.v)} hint="Awaiting reply" icon={<MessageSquare size={18} />} />
        <StatCard label="Customers" value={String(cust.v)} hint="All time" icon={<Users size={18} />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Sales — last 14 days">
          <div className="flex h-52 items-end gap-1.5 sm:gap-2.5" role="img" aria-label="Daily sales chart">
            {days.map((d) => (
              <div key={d.key} className="group flex h-full flex-1 flex-col justify-end">
                <div className="relative w-full rounded-t-sm bg-aqua-teal/85 transition group-hover:bg-deep" style={{ height: `${Math.max(2, (d.total / max) * 100)}%` }}>
                  <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-rich px-2 py-1 text-[10px] text-ivory group-hover:block">{formatINR(d.total)}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted"><span>{days[0].label}</span><span>{days[13].label}</span></div>
        </Card>
        <Card title="New enquiries" action={<Link href="/admin/enquiries" className="text-xs text-aqua-teal hover:underline">View all</Link>}>
          {newEnq.length === 0 ? <p className="py-6 text-center text-sm text-muted">You’re all caught up.</p> : (
            <ul className="-my-2 divide-y divide-line">
              {newEnq.map((e) => (
                <li key={e.id}><Link href={`/admin/enquiries/${e.id}`} className="block py-3 hover:opacity-80">
                  <div className="flex justify-between gap-3"><span className="font-medium text-deep">{e.name}</span><span className="text-xs text-muted">{formatDateTime(e.createdAt)}</span></div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{e.type === "custom_order" ? "Custom order · " : ""}{e.message}</p>
                </Link></li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Recent orders" action={<Link href="/admin/orders" className="text-xs text-aqua-teal hover:underline">View all</Link>}>
          {recent.length === 0 ? <Empty title="No orders yet" /> : (
            <div className="-mx-5 -my-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <tbody className="divide-y divide-line">
                  {recent.map((r) => (
                    <tr key={r.id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3"><Link href={`/admin/orders/${r.id}`} className="font-medium text-deep hover:underline">{orderNumber(r.number)}</Link></td>
                      <td className="px-5 py-3">{r.customerName}</td>
                      <td className="px-5 py-3"><Badge value={r.paymentStatus} /></td>
                      <td className="px-5 py-3"><Badge value={r.status} /></td>
                      <td className="px-5 py-3 text-right font-medium">{formatINR(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Low stock" action={<Link href="/admin/products" className="text-xs text-aqua-teal hover:underline">Products</Link>}>
          {lowStock.length === 0 ? <p className="py-6 text-center text-sm text-muted">Stock levels look healthy.</p> : (
            <ul className="-my-2 divide-y divide-line">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3">
                  <Link href={`/admin/products/${p.id}`} className="text-sm text-deep hover:underline">{p.name}</Link>
                  <span className={p.stock === 0 ? "text-xs font-medium text-danger" : "text-xs text-amber-700"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
