import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { ORDER_STATUSES } from "@/db/schema";
import { PageHeader, Table, Badge, Tabs, SearchBox, Pager, Empty } from "@/components/admin/ui";
import { formatDateTime, formatINR, orderNumber } from "@/lib/utils";

export const metadata = { title: "Orders" };
const PER = 25;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const o = schema.orders;
  const where: SQL[] = [];
  if (sp.status === "unpaid") where.push(eq(o.paymentStatus, "pending"));
  else if (sp.status && (ORDER_STATUSES as readonly string[]).includes(sp.status)) where.push(eq(o.status, sp.status as "pending"));
  if (sp.q) {
    const q = sp.q.trim().replace(/^STB-/i, "");
    const num = Number(q) - 1000;
    where.push(or(ilike(o.customerName, `%${sp.q}%`), ilike(o.customerPhone, `%${q}%`), ilike(o.customerEmail, `%${sp.q}%`), Number.isInteger(num) && num > 0 ? eq(o.number, num) : undefined)!);
  }
  const page = Math.max(1, Number(sp.page) || 1);
  const cond = where.length ? and(...where) : undefined;
  const [rows, [{ n }], counts] = await Promise.all([
    db.query.orders.findMany({ where: cond, orderBy: [desc(o.createdAt)], limit: PER, offset: (page - 1) * PER, with: { items: { columns: { quantity: true } } } }),
    db.select({ n: sql<number>`count(*)::int` }).from(o).where(cond),
    db.select({ s: o.status, n: sql<number>`count(*)::int` }).from(o).groupBy(o.status),
  ]);
  const c = (s: string) => counts.find((x) => x.s === s)?.n;
  const tab = (key: string, label: string) => ({ key, label, href: key === "all" ? "/admin/orders" : `/admin/orders?status=${key}`, count: key === "all" ? counts.reduce((a, x) => a + x.n, 0) : c(key) });
  const href = (pg: number) => `/admin/orders?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.status && { status: sp.status }), page: String(pg) })}`;

  return (
    <>
      <PageHeader title="Orders" description="Track payments, stitching and delivery." />
      <Tabs active={sp.status ?? "all"} items={[tab("all", "All"), tab("confirmed", "To process"), tab("in_stitching", "In stitching"), tab("ready", "Ready"), tab("shipped", "Shipped"), tab("delivered", "Delivered"), { key: "unpaid", label: "Unpaid", href: "/admin/orders?status=unpaid" }, tab("cancelled", "Cancelled")]} />
      <SearchBox placeholder="Search order no., name, phone or email…" defaultValue={sp.q} hidden={{ status: sp.status }} />
      {rows.length === 0 ? <div className="rounded-lg border border-line bg-white"><Empty title="No orders here yet" /></div> : (
        <Table head={["Order", "Date", "Customer", "Items", "Payment", "Status", "Total"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-ivory/40">
              <td className="px-4 py-3"><Link href={`/admin/orders/${r.id}`} className="font-medium text-deep hover:underline">{orderNumber(r.number)}</Link></td>
              <td className="px-4 py-3 text-muted">{formatDateTime(r.createdAt)}</td>
              <td className="px-4 py-3"><p>{r.customerName}</p><p className="text-xs text-muted">{r.customerPhone}</p></td>
              <td className="px-4 py-3">{r.items.reduce((s, i) => s + i.quantity, 0)}</td>
              <td className="px-4 py-3"><Badge value={r.paymentStatus} /></td>
              <td className="px-4 py-3"><Badge value={r.status} /></td>
              <td className="px-4 py-3 text-right font-medium">{formatINR(r.total)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} pages={Math.ceil(n / PER)} href={href} />
    </>
  );
}
