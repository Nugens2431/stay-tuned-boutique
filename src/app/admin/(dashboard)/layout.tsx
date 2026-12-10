import type { Metadata } from "next";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [[o], [e], [rv]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(eq(schema.orders.status, "confirmed")),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.enquiries).where(eq(schema.enquiries.status, "new")),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.reviews).where(eq(schema.reviews.status, "pending")),
  ]);
  return (
    <div className="min-h-screen bg-[#F7F5F0] font-sans">
      <AdminNav user={admin} counts={{ orders: o.n, enquiries: e.n, reviews: rv.n }} />
      <div className="lg:pl-64"><main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</main></div>
    </div>
  );
}
