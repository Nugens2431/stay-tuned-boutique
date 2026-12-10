"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { upsertCustomer } from "@/lib/customers";
import { rateLimit } from "@/lib/rate-limit";
import { uploadImage, UploadError } from "@/lib/storage";
import { sendEmail, emailShell, esc, detailsTable, measurementsTable, notifyRecipients, button } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/utils";
import { MEASUREMENT_FIELDS, SITE_URL } from "@/lib/site";
import type { Measurements } from "@/db/schema";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string> };

const base = z.object({
  type: z.enum(["general", "custom_order", "product"]),
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().min(10, "Enter a valid mobile number").max(16),
  email: z.string().trim().email("Enter a valid email").max(120).optional().or(z.literal("")),
  subject: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10, "Please tell us a little more (10+ characters)").max(3000),
  garmentType: z.string().trim().max(60).optional(),
  occasion: z.string().trim().max(60).optional(),
  budget: z.string().trim().max(60).optional(),
  requiredBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  productSlug: z.string().max(120).optional(),
});

export async function submitEnquiry(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you!" }; // honeypot
  if (!(await rateLimit("enquiry", 5, 10 * 60_000))) return { ok: false, message: "Too many submissions. Please try again in a few minutes." };

  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== "")) as Record<string, string>;
  const parsed = base.safeParse(raw);
  if (!parsed.success) {
    const errors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  if (!phone) return { ok: false, message: "Please check the highlighted fields.", errors: { phone: "Enter a valid 10-digit mobile number" } };

  const measurements: Measurements = {};
  for (const f of [...MEASUREMENT_FIELDS.map((m) => m.key), "notes" as const]) {
    const v = raw[`m_${f}`]?.trim();
    if (v) measurements[f] = v.slice(0, f === "notes" ? 500 : 20);
  }
  const hasMeasurements = Object.keys(measurements).length > 0;

  const files = fd.getAll("references").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 3);
  let referenceImages: string[] = [];
  try {
    referenceImages = await Promise.all(files.map((f) => uploadImage(f, "enquiries")));
  } catch (e) {
    return { ok: false, message: e instanceof UploadError ? e.message : "Image upload failed. Try smaller images." };
  }

  try {
    const product = d.productSlug ? await db.query.products.findFirst({ where: eq(schema.products.slug, d.productSlug), columns: { id: true, name: true } }) : undefined;
    const customerId = await upsertCustomer(db, { name: d.name, phone, email: d.email || null, measurements: hasMeasurements ? measurements : undefined });
    const [enq] = await db.insert(schema.enquiries).values({
      type: d.type, customerId, productId: product?.id, name: d.name, phone, email: d.email || null,
      subject: d.subject || (product ? `About: ${product.name}` : null), message: d.message,
      garmentType: d.garmentType, occasion: d.occasion, budget: d.budget, requiredBy: d.requiredBy || null,
      measurements: hasMeasurements ? measurements : null, referenceImages,
    }).returning({ id: schema.enquiries.id });

    await sendEnquiryEmails({ ...d, phone, id: enq.id, productName: product?.name, productSlug: d.productSlug, measurements: hasMeasurements ? measurements : null, referenceImages });
    return { ok: true, message: d.type === "custom_order"
      ? "Thank you! We’ve received your custom order request and will get in touch soon to discuss the design and quote."
      : "Thank you for reaching out. We’ll get back to you shortly." };
  } catch (e) {
    console.error("[enquiry]", e);
    return { ok: false, message: "Something went wrong. Please try again or message us on WhatsApp." };
  }
}

const TYPE_LABEL = { general: "General enquiry", custom_order: "Custom order request", product: "Product enquiry" } as const;

/** Boutique gets every detail (reply goes straight to the customer); the customer gets a confirmation if they left an email. */
async function sendEnquiryEmails(e: z.infer<typeof base> & {
  id: string; phone: string; productName?: string; measurements: Measurements | null; referenceImages: string[];
}) {
  const label = TYPE_LABEL[e.type];
  const details = detailsTable([
    ["Type", label], ["Name", e.name], ["Phone", e.phone], ["Email", e.email], ["Product", e.productName], ["Subject", e.subject],
    ["Garment", e.garmentType], ["Occasion", e.occasion], ["Budget", e.budget], ["Needed by", e.requiredBy],
  ]);
  const message = `<p style="margin:16px 0 4px;color:#7a8486">Message</p><p style="white-space:pre-line;margin:0">${esc(e.message)}</p>`;
  const meas = e.measurements ? `<p style="margin:18px 0 0;color:#7a8486">Measurements (inches)</p>${measurementsTable(e.measurements)}` : "";
  const imgs = e.referenceImages.length
    ? `<p style="margin:18px 0 6px;color:#7a8486">Reference images</p>${e.referenceImages.map((u) => `<a href="${u}"><img src="${u}" alt="Reference" width="160" style="width:160px;height:auto;margin:0 8px 8px 0;border:1px solid #eee"></a>`).join("")}`
    : "";
  const wa = `https://wa.me/91${e.phone.replace(/\D/g, "").slice(-10)}`;

  const owners = await notifyRecipients();
  const jobs: Promise<unknown>[] = [];
  if (owners.length) {
    jobs.push(sendEmail(owners, `${label} — ${e.name}${e.productName ? ` · ${e.productName}` : ""}`, emailShell(`New ${label.toLowerCase()}`,
      `${details}${message}${meas}${imgs}${button(`${SITE_URL}/admin/enquiries/${e.id}`, "Open in admin")}<p style="font-size:13px">Or reply on <a href="${wa}" style="color:#0B6B74">WhatsApp</a>${e.email ? " — replying to this email goes straight to the customer" : ""}.</p>`),
      { replyTo: e.email || undefined }));
  }
  if (e.email) {
    const { contact } = await getSettings();
    jobs.push(sendEmail(e.email, e.type === "custom_order" ? "We’ve received your custom order request — Stay Tuned Boutique" : "Thanks for contacting Stay Tuned Boutique",
      emailShell(`Thank you, ${esc(e.name.split(" ")[0])}`,
        `<p>${e.type === "custom_order"
          ? "We’ve received your custom order request. Our designer will contact you soon to discuss the design, fabric and quote."
          : "We’ve received your message and will get back to you shortly."}</p>
        <p style="margin:18px 0 4px;color:#7a8486">What you sent us</p>${detailsTable([["Product", e.productName], ["Garment", e.garmentType], ["Occasion", e.occasion], ["Needed by", e.requiredBy]])}<p style="white-space:pre-line;margin:0">${esc(e.message)}</p>
        ${contact.whatsapp ? button(`https://wa.me/91${contact.whatsapp.replace(/\D/g, "").slice(-10)}`, "Chat with us on WhatsApp") : ""}`),
      { replyTo: owners[0] }));
  }
  await Promise.allSettled(jobs);
}

/* --------------------------------------------------------------- reviews */
const reviewSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(60),
  city: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(16).optional(),
  rating: z.coerce.number().int().min(1, "Please choose a star rating").max(5),
  title: z.string().trim().max(100).optional(),
  body: z.string().trim().min(15, "Please write a few more words (15+ characters)").max(2000),
  productSlug: z.string().max(120).optional(),
});

export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you!" }; // honeypot
  if (!(await rateLimit("review", 3, 30 * 60_000))) return { ok: false, message: "Too many reviews from this device. Please try again later." };

  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== "")) as Record<string, string>;
  const parsed = reviewSchema.safeParse({ rating: 0, ...raw });
  if (!parsed.success) {
    const errors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  const d = parsed.data;
  const phone = d.phone ? normalizePhone(d.phone) : null;
  if (d.phone && !phone) return { ok: false, message: "Please check the highlighted fields.", errors: { phone: "Enter a valid 10-digit mobile number" } };

  const product = d.productSlug ? await db.query.products.findFirst({ where: eq(schema.products.slug, d.productSlug), columns: { id: true, name: true } }) : null;
  const { hasPaidOrder } = await import("@/lib/reviews");
  const verified = phone ? await hasPaidOrder(phone) : false;

  const [rev] = await db.insert(schema.reviews).values({
    productId: product?.id ?? null, name: d.name, city: d.city || null, phone, rating: d.rating,
    title: d.title || null, body: d.body, source: "website", verified, status: "pending",
  }).returning({ id: schema.reviews.id });

  const owners = await notifyRecipients();
  if (owners.length) {
    await sendEmail(owners, `New ${d.rating}★ review — ${d.name}${product ? ` · ${product.name}` : ""}`, emailShell("New review waiting for approval",
      `${detailsTable([["Rating", "★".repeat(d.rating) + "☆".repeat(5 - d.rating)], ["Name", d.name], ["City", d.city], ["Phone", phone], ["Verified buyer", verified ? "Yes — matches a paid order" : "No"], ["Product", product?.name], ["Title", d.title]])}
       <p style="white-space:pre-line">${esc(d.body)}</p>${button(`${SITE_URL}/admin/reviews?status=pending`, "Approve in admin")}`));
  }
  void rev;
  return { ok: true, message: "Thank you for your review! It will appear on the site once our team has checked it." };
}
