import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { ENQUIRY_STATUSES } from "@/db/schema";
import { PageHeader, Table, Badge, Tabs, SearchBox, Pager, Empty } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Enquiries" };
const PER = 25;
const TYPE: Record<string, string> = { general: "General", custom_order: "Custom order", product: "Product" };

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; type?: string; page?: string }> }) {
  const sp = await searchParams;
  const e = schema.enquiries;
  const where: SQL[] = [];
  if (sp.status && (ENQUIRY_STATUSES as readonly string[]).includes(sp.status)) where.push(eq(e.status, sp.status as "new"));
  if (sp.type && TYPE[sp.type]) where.push(eq(e.type, sp.type as "general"));
  if (sp.q) where.push(or(ilike(e.name, `%${sp.q}%`), ilike(e.phone, `%${sp.q}%`), ilike(e.message, `%${sp.q}%`))!);
  const page = Math.max(1, Number(sp.page) || 1);
  const cond = where.length ? and(...where) : undefined;
  const [rows, [{ n }], counts] = await Promise.all([
    db.query.enquiries.findMany({ where: cond, orderBy: [desc(e.createdAt)], limit: PER, offset: (page - 1) * PER }),
    db.select({ n: sql<number>`count(*)::int` }).from(e).where(cond),
    db.select({ s: e.status, n: sql<number>`count(*)::int` }).from(e).groupBy(e.status),
  ]);
  const tab = (k: string, l: string) => ({ key: k, label: l, href: k === "all" ? "/admin/enquiries" : `/admin/enquiries?status=${k}`, count: k === "all" ? counts.reduce((a, x) => a + x.n, 0) : counts.find((x) => x.s === k)?.n ?? 0 });

  return (
    <>
      <PageHeader title="Enquiries" description="Contact messages, product questions and custom order requests." />
      <Tabs active={sp.status ?? "all"} items={[tab("all", "All"), tab("new", "New"), tab("in_progress", "In progress"), tab("quoted", "Quoted"), tab("converted", "Converted"), tab("closed", "Closed")]} />
      <SearchBox placeholder="Search name, phone or message…" defaultValue={sp.q} hidden={{ status: sp.status }} />
      {rows.length === 0 ? <div className="rounded-lg border border-line bg-white"><Empty title="No enquiries" /></div> : (
        <Table head={["From", "Type", "Message", "Status", "Received"]}>
          {rows.map((r) => (
            <tr key={r.id} className={r.status === "new" ? "bg-amber-50/40 hover:bg-ivory/40" : "hover:bg-ivory/40"}>
              <td className="px-4 py-3"><Link href={`/admin/enquiries/${r.id}`} className="font-medium text-deep hover:underline">{r.name}</Link><p className="text-xs text-muted">{r.phone}</p></td>
              <td className="px-4 py-3 text-muted">{TYPE[r.type]}{r.referenceImages.length > 0 && " · 🖼"}</td>
              <td className="max-w-sm px-4 py-3"><p className="line-clamp-2 text-muted">{r.message}</p></td>
              <td className="px-4 py-3"><Badge value={r.status} /></td>
              <td className="px-4 py-3 text-muted">{formatDateTime(r.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} pages={Math.ceil(n / PER)} href={(p) => `/admin/enquiries?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.status && { status: sp.status }), page: String(p) })}`} />
    </>
  );
}
