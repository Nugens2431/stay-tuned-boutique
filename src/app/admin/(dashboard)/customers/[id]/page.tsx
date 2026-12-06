import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { db, schema } from "@/db";
import { Card, Badge, PageHeader, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateCustomer } from "@/app/admin/actions/manage";
import { MEASUREMENT_FIELDS } from "@/lib/site";
import { formatDate, formatDateTime, formatINR, orderNumber, whatsappLink } from "@/lib/utils";

export const metadata = { title: "Customer" };

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await db.query.customers.findFirst({
    where: eq(schema.customers.id, id),
    with: { orders: { orderBy: [desc(schema.orders.createdAt)] }, enquiries: { orderBy: [desc(schema.enquiries.createdAt)] } },
  });
  if (!c) notFound();
  const paid = c.orders.filter((o) => o.paymentStatus === "paid");
  const spent = paid.reduce((s, o) => s + o.total, 0);
  const a = c.lastAddress;

  return (
    <>
      <Link href="/admin/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-deep"><ArrowLeft size={14} /> Customers</Link>
      <PageHeader title={c.name} description={`Customer since ${formatDate(c.createdAt)} · ${paid.length} paid orders · ${formatINR(spent)} spent`}
        actions={<a href={whatsappLink(c.phone, `Hi ${c.name.split(" ")[0]}, this is Stay Tuned Boutique.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md bg-[#25D366] px-4 py-2 text-sm font-medium text-white"><MessageCircle size={15} /> WhatsApp</a>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Card title={`Orders (${c.orders.length})`}>
            {c.orders.length === 0 ? <p className="text-sm text-muted">No orders yet.</p> : (
              <ul className="-my-2 divide-y divide-line">
                {c.orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <Link href={`/admin/orders/${o.id}`} className="font-medium text-deep hover:underline">{orderNumber(o.number)}</Link>
                    <span className="text-muted">{formatDateTime(o.createdAt)}</span>
                    <span className="flex gap-2"><Badge value={o.paymentStatus} /><Badge value={o.status} /></span>
                    <span className="font-medium">{formatINR(o.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={`Enquiries (${c.enquiries.length})`}>
            {c.enquiries.length === 0 ? <p className="text-sm text-muted">No enquiries.</p> : (
              <ul className="-my-2 divide-y divide-line">
                {c.enquiries.map((e) => (
                  <li key={e.id} className="py-3 text-sm">
                    <div className="flex justify-between gap-3"><Link href={`/admin/enquiries/${e.id}`} className="font-medium text-deep hover:underline">{e.type === "custom_order" ? "Custom order" : e.subject || "Enquiry"}</Link><Badge value={e.status} /></div>
                    <p className="mt-1 line-clamp-2 text-muted">{e.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <Card title="Profile">
          <ActionForm action={updateCustomer} submitLabel="Save customer">
            <input type="hidden" name="id" value={c.id} />
            <div className="space-y-4">
              <label className="block"><span className="label">Name</span><input name="name" defaultValue={c.name} className={inputCls} /></label>
              <label className="block"><span className="label">Phone</span><input value={c.phone} disabled className={inputCls} /></label>
              <label className="block"><span className="label">Email</span><input name="email" defaultValue={c.email ?? ""} className={inputCls} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="label">City</span><input name="city" defaultValue={c.city ?? ""} className={inputCls} /></label>
                <label className="block"><span className="label">State</span><input name="state" defaultValue={c.state ?? ""} className={inputCls} /></label>
              </div>
              {a && <p className="rounded-md bg-ivory/50 p-3 text-xs leading-5 text-muted"><b className="text-deep">Last address:</b> {a.line1}{a.line2 && `, ${a.line2}`}, {a.city}, {a.state} – {a.pincode}</p>}
              <div>
                <span className="label">Saved measurements (inches)</span>
                <div className="grid grid-cols-2 gap-2">
                  {MEASUREMENT_FIELDS.map((f) => (
                    <label key={f.key} className="block"><span className="text-[11px] text-muted">{f.label}</span><input name={`m_${f.key}`} defaultValue={c.measurements?.[f.key] ?? ""} className={`${inputCls} py-1.5`} /></label>
                  ))}
                </div>
              </div>
              <label className="block"><span className="label">Notes (private)</span><textarea name="notes" rows={4} defaultValue={c.notes ?? ""} placeholder="Preferences, fittings, follow-ups…" className={inputCls} /></label>
              <p className="text-xs text-muted">Marketing consent: {c.marketingOptIn ? "Yes" : "No"}</p>
            </div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
