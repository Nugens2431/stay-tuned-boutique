"use server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { ORDER_STATUSES, PAYMENT_STATUSES, ENQUIRY_STATUSES } from "@/db/schema";
import { requireAdmin, requireOwner } from "@/lib/auth";
import { saveSettings, type SiteSettings } from "@/lib/settings";
import { slugify } from "@/lib/utils";

type R = { error: string; ok?: string };
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/* ---------------------------------------------------------------- categories */
export async function saveCategory(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  const id = str(fd, "id") || undefined;
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Name is required" };
  const slug = slugify(str(fd, "slug") || name);
  const clash = await db.query.categories.findFirst({ where: and(eq(schema.categories.slug, slug), id ? ne(schema.categories.id, id) : undefined) });
  if (clash) return { error: `Slug “${slug}” is already in use` };
  const values = {
    name, slug, description: str(fd, "description") || null, imageUrl: str(fd, "imageUrl") || null,
    sortOrder: Number(str(fd, "sortOrder")) || 0, isActive: fd.get("isActive") === "on",
    seoTitle: str(fd, "seoTitle") || null, seoDescription: str(fd, "seoDescription") || null,
  };
  if (id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, id));
  else await db.insert(schema.categories).values(values);
  revalidatePath("/", "layout");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategory(fd: FormData) {
  await requireAdmin();
  await db.delete(schema.categories).where(eq(schema.categories.id, z.string().uuid().parse(fd.get("id"))));
  revalidatePath("/", "layout");
  redirect("/admin/categories");
}

/* ---------------------------------------------------------------- orders */
export async function updateOrder(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  const id = z.string().uuid().parse(fd.get("id"));
  const status = z.enum(ORDER_STATUSES).parse(fd.get("status"));
  const paymentStatus = z.enum(PAYMENT_STATUSES).parse(fd.get("paymentStatus"));
  await db.update(schema.orders).set({
    status, paymentStatus, trackingNumber: str(fd, "trackingNumber") || null, courier: str(fd, "courier") || null,
    adminNotes: str(fd, "adminNotes").slice(0, 3000) || null,
  }).where(eq(schema.orders.id, id));
  revalidatePath(`/admin/orders/${id}`);
  return { error: "", ok: "Order updated" };
}

/* ---------------------------------------------------------------- customers */
export async function updateCustomer(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  const id = z.string().uuid().parse(fd.get("id"));
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Name is required" };
  const email = str(fd, "email");
  if (email && !z.string().email().safeParse(email).success) return { error: "Invalid email" };
  const m: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (k.startsWith("m_") && String(v).trim()) m[k.slice(2)] = String(v).trim().slice(0, 500);
  await db.update(schema.customers).set({
    name, email: email || null, city: str(fd, "city") || null, state: str(fd, "state") || null,
    notes: str(fd, "notes").slice(0, 3000) || null, measurements: Object.keys(m).length ? m : null,
  }).where(eq(schema.customers.id, id));
  revalidatePath(`/admin/customers/${id}`);
  return { error: "", ok: "Customer saved" };
}

/* ---------------------------------------------------------------- enquiries */
export async function updateEnquiry(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  const id = z.string().uuid().parse(fd.get("id"));
  const status = z.enum(ENQUIRY_STATUSES).parse(fd.get("status"));
  await db.update(schema.enquiries).set({ status, adminNotes: str(fd, "adminNotes").slice(0, 3000) || null }).where(eq(schema.enquiries.id, id));
  revalidatePath("/admin/enquiries");
  return { error: "", ok: "Enquiry updated" };
}

export async function deleteEnquiry(fd: FormData) {
  await requireAdmin();
  await db.delete(schema.enquiries).where(eq(schema.enquiries.id, z.string().uuid().parse(fd.get("id"))));
  redirect("/admin/enquiries");
}

/* ---------------------------------------------------------------- content */
export async function saveContent(_: R, fd: FormData): Promise<R> {
  await requireAdmin();
  try {
    const value = JSON.parse(String(fd.get("payload"))) as SiteSettings;
    if (!value?.hero?.slides || !value.contact || !value.shipping) return { error: "Invalid content" };
    value.shipping.flatRate = Math.max(0, Number(value.shipping.flatRate) || 0);
    value.shipping.freeAbove = Math.max(0, Number(value.shipping.freeAbove) || 0);
    // Links render as <a href>: only https URLs. Verification codes: token characters only.
    const https = (u: unknown) => (typeof u === "string" && /^https:\/\/\S+$/.test(u.trim()) ? u.trim() : "");
    const code = (c: unknown) => (typeof c === "string" ? c.replace(/[^A-Za-z0-9_-]/g, "") : "");
    if (value.social) for (const k of Object.keys(value.social) as (keyof SiteSettings["social"])[]) value.social[k] = https(value.social[k]);
    if (value.seo) { value.seo.googleVerification = code(value.seo.googleVerification); value.seo.bingVerification = code(value.seo.bingVerification); }
    await saveSettings(value);
  } catch { return { error: "Could not save content" }; }
  revalidatePath("/", "layout");
  return { error: "", ok: "Website content updated" };
}

/** Clears cached pages (e.g. after products are imported by script, which doesn't refresh the site by itself). */
export async function refreshSite() {
  await requireAdmin();
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- admin users */
export async function changePassword(_: R, fd: FormData): Promise<R> {
  const admin = await requireAdmin();
  const current = String(fd.get("current") ?? ""), next = String(fd.get("next") ?? "");
  if (next.length < 10) return { error: "New password must be at least 10 characters" };
  if (next !== String(fd.get("confirm") ?? "")) return { error: "Passwords don’t match" };
  const user = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.id, admin.id) });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is incorrect" };
  await db.update(schema.adminUsers).set({ passwordHash: await bcrypt.hash(next, 12) }).where(eq(schema.adminUsers.id, admin.id));
  return { error: "", ok: "Password changed" };
}

export async function addStaff(_: R, fd: FormData): Promise<R> {
  await requireOwner();
  const email = str(fd, "email").toLowerCase(), name = str(fd, "name"), password = String(fd.get("password") ?? "");
  const role = fd.get("role") === "owner" ? "owner" : "staff";
  if (!z.string().email().safeParse(email).success || name.length < 2) return { error: "Enter a name and valid email" };
  if (password.length < 10) return { error: "Password must be at least 10 characters" };
  if (await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.email, email) })) return { error: "That email already has access" };
  await db.insert(schema.adminUsers).values({ name, email, role, passwordHash: await bcrypt.hash(password, 12) });
  revalidatePath("/admin/settings");
  return { error: "", ok: `${name} can now sign in` };
}

export async function toggleStaff(fd: FormData) {
  const admin = await requireOwner();
  const id = z.string().uuid().parse(fd.get("id"));
  if (id === admin.id) return;
  const u = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.id, id) });
  if (u) await db.update(schema.adminUsers).set({ isActive: !u.isActive }).where(eq(schema.adminUsers.id, id));
  revalidatePath("/admin/settings");
}
