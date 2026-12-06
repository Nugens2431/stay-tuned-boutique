import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, MessageCircle, Phone, Mail } from "lucide-react";
import { db, schema } from "@/db";
import { ENQUIRY_STATUSES } from "@/db/schema";
import { Card, Badge, PageHeader, inputCls, btnDanger } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { updateEnquiry, deleteEnquiry } from "@/app/admin/actions/manage";
import { MEASUREMENT_FIELDS } from "@/lib/site";
import { formatDate, formatDateTime, whatsappLink } from "@/lib/utils";

export const metadata = { title: "Enquiry" };

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const e = await db.query.enquiries.findFirst({ where: eq(schema.enquiries.id, id), with: { product: { columns: { id: true, name: true, slug: true } } } });
  if (!e) notFound();
  const facts = [["Garment", e.garmentType], ["Occasion", e.occasion], ["Budget", e.budget], ["Needed by", e.requiredBy && formatDate(e.requiredBy)]].filter(([, v]) => v);

  return (
    <>
      <Link href="/admin/enquiries" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-deep"><ArrowLeft size={14} /> Enquiries</Link>
      <PageHeader title={e.type === "custom_order" ? `Custom order — ${e.name}` : e.subject || `Enquiry from ${e.name}`} description={`Received ${formatDateTime(e.createdAt)}`} actions={<Badge value={e.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Message">
            {e.product && <p className="mb-3 text-sm">Product: <Link href={`/admin/products/${e.product.id}`} className="text-aqua-teal hover:underline">{e.product.name}</Link></p>}
            <p className="whitespace-pre-line text-[15px] leading-7">{e.message}</p>
            {facts.length > 0 && <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="text-sm font-medium">{v}</dd></div>)}</dl>}
          </Card>
          {e.referenceImages.length > 0 && (
            <Card title="Reference images">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {e.referenceImages.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="relative block aspect-[3/4] overflow-hidden rounded-md bg-ivory"><Image src={u} alt="Reference" fill sizes="240px" className="object-cover" /></a>)}
              </div>
            </Card>
          )}
          {e.measurements && (
            <Card title="Measurements (inches)">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {MEASUREMENT_FIELDS.filter((f) => e.measurements?.[f.key]).map((f) => <div key={f.key}><dt className="text-xs text-muted">{f.label}</dt><dd className="font-medium">{e.measurements![f.key]}</dd></div>)}
              </dl>
              {e.measurements.notes && <p className="mt-3 text-sm"><span className="text-muted">Notes:</span> {e.measurements.notes}</p>}
            </Card>
          )}
        </div>
        <div className="space-y-6">
          <Card title="Contact">
            <p className="font-medium text-deep">{e.customerId ? <Link href={`/admin/customers/${e.customerId}`} className="hover:underline">{e.name}</Link> : e.name}</p>
            <div className="mt-3 space-y-2 text-sm">
              <a href={`tel:${e.phone}`} className="flex items-center gap-2 hover:text-aqua-teal"><Phone size={14} /> {e.phone}</a>
              {e.email && <a href={`mailto:${e.email}`} className="flex items-center gap-2 hover:text-aqua-teal"><Mail size={14} /> {e.email}</a>}
            </div>
            <a href={whatsappLink(e.phone, `Hi ${e.name.split(" ")[0]}, thank you for contacting Stay Tuned Boutique!`)} target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#25D366] px-4 py-2 text-sm font-medium text-white"><MessageCircle size={15} /> Reply on WhatsApp</a>
          </Card>
          <Card title="Follow-up">
            <ActionForm action={updateEnquiry} submitLabel="Update">
              <input type="hidden" name="id" value={e.id} />
              <label className="block"><span className="label">Status</span><select name="status" defaultValue={e.status} className={inputCls}>{ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select></label>
              <label className="mt-4 block"><span className="label">Internal notes</span><textarea name="adminNotes" rows={5} defaultValue={e.adminNotes ?? ""} placeholder="Quote sent, fabric chosen, follow-up date…" className={inputCls} /></label>
            </ActionForm>
            <form action={deleteEnquiry} className="mt-4 border-t border-line pt-4"><input type="hidden" name="id" value={e.id} />
              <ConfirmSubmit className={btnDanger} message="Delete this enquiry permanently?">Delete</ConfirmSubmit></form>
          </Card>
        </div>
      </div>
    </>
  );
}
