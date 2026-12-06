import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAdmin } from "@/lib/auth";

const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // prevent CSV formula injection in Excel
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET() {
  if (!(await getAdmin())) return new Response("Unauthorised", { status: 401 });
  const c = schema.customers, o = schema.orders;
  const rows = await db.select({
    c, orders: sql<number>`(select count(*)::int from ${o} where ${o.customerId} = ${c.id} and ${o.paymentStatus}='paid')`,
    spent: sql<number>`(select coalesce(sum(${o.total}),0)::int from ${o} where ${o.customerId} = ${c.id} and ${o.paymentStatus}='paid')`,
  }).from(c).orderBy(desc(c.createdAt));
  const head = ["Name", "Phone", "Email", "City", "State", "Paid orders", "Total spent (INR)", "Marketing opt-in", "Customer since"];
  const body = rows.map(({ c, orders, spent }) => [c.name, c.phone, c.email, c.city, c.state, orders, (spent / 100).toFixed(2), c.marketingOptIn ? "Yes" : "No", c.createdAt.toISOString().slice(0, 10)].map(cell).join(","));
  const csv = "﻿" + [head.map(cell).join(","), ...body].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="stay-tuned-customers-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
