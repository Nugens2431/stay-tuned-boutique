"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { upsertCustomer } from "@/lib/customers";
import { rateLimit } from "@/lib/rate-limit";
import { uploadImage, UploadError } from "@/lib/storage";
import { sendEmail, emailShell, esc } from "@/lib/email";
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

    const owner = process.env.ORDER_NOTIFY_EMAIL;
    if (owner) {
      void sendEmail(owner, `New ${d.type === "custom_order" ? "custom order" : ""} enquiry from ${d.name}`, emailShell("New enquiry",
        `<p><b>${esc(d.name)}</b> · ${esc(phone)}${d.email ? ` · ${esc(d.email)}` : ""}</p><p style="white-space:pre-line">${esc(d.message)}</p><p><a href="${SITE_URL}/admin/enquiries/${enq.id}">Open in admin</a></p>`));
    }
    return { ok: true, message: d.type === "custom_order"
      ? "Thank you! We’ve received your custom order request and will get in touch soon to discuss the design and quote."
      : "Thank you for reaching out. We’ll get back to you shortly." };
  } catch (e) {
    console.error("[enquiry]", e);
    return { ok: false, message: "Something went wrong. Please try again or message us on WhatsApp." };
  }
}
