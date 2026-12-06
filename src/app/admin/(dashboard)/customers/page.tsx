import Link from "next/link";
import { desc, ilike, or, sql } from "drizzle-orm";
import { Download } from "lucide-react";
import { db, schema } from "@/db";
import { PageHeader, Table, SearchBox, Pager, Empty, btnSecondary } from "@/components/admin/ui";
import { formatDate, formatINR } from "@/lib/utils";

export const metadata = { title: "Customers" };
const PER = 25;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const c = schema.customers, o = schema.orders;
  const cond = sp.q ? or(ilike(c.name, `%${sp.q}%`), ilike(c.phone, `%${sp.q}%`), ilike(c.email, `%${sp.q}%`), ilike(c.city, `%${sp.q}%`)) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, [{ n }]] = await Promise.all([
    db.select({
      c,
      orders: sql<number>`(select count(*)::int from ${o} where ${o.customerId} = ${c.id} and ${o.paymentStatus} = 'paid')`,
      spent: sql<number>`(select coalesce(sum(${o.total}),0)::int from ${o} where ${o.customerId} = ${c.id} and ${o.paymentStatus} = 'paid')`,
      enquiries: sql<number>`(select count(*)::int from ${schema.enquiries} where ${schema.enquiries.customerId} = ${c.id})`,
    }).from(c).where(cond).orderBy(desc(c.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ n: sql<number>`count(*)::int` }).from(c).where(cond),
  ]);
  return (
    <>
      <PageHeader title="Customers" description={`${n} customers — created automatically from orders and enquiries.`}
        actions={<a href="/api/admin/customers/export" className={btnSecondary}><Download size={15} /> Export CSV</a>} />
      <SearchBox placeholder="Search name, phone, email or city…" defaultValue={sp.q} />
      {rows.length === 0 ? <div className="rounded-lg border border-line bg-white"><Empty title="No customers yet" /></div> : (
        <Table head={["Customer", "Contact", "Location", "Orders", "Spent", "Enquiries", "Since"]}>
          {rows.map(({ c, orders, spent, enquiries }) => (
            <tr key={c.id} className="hover:bg-ivory/40">
              <td className="px-4 py-3"><Link href={`/admin/customers/${c.id}`} className="font-medium text-deep hover:underline">{c.name}</Link>{c.measurements && <span className="ml-2 text-[10px] text-gold-dark">📏</span>}</td>
              <td className="px-4 py-3"><p>{c.phone}</p><p className="text-xs text-muted">{c.email}</p></td>
              <td className="px-4 py-3 text-muted">{[c.city, c.state].filter(Boolean).join(", ") || "—"}</td>
              <td className="px-4 py-3">{orders}</td>
              <td className="px-4 py-3">{formatINR(spent)}</td>
              <td className="px-4 py-3">{enquiries}</td>
              <td className="px-4 py-3 text-muted">{formatDate(c.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} pages={Math.ceil(n / PER)} href={(p) => `/admin/customers?${new URLSearchParams({ ...(sp.q && { q: sp.q }), page: String(p) })}`} />
    </>
  );
}
