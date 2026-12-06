import "server-only";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Address, Measurements } from "@/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Creates or updates a customer keyed by phone. Never overwrites existing data with blanks. */
export async function upsertCustomer(
  tx: Tx | typeof db,
  c: { name: string; phone: string; email?: string | null; address?: Address; measurements?: Measurements; marketingOptIn?: boolean },
) {
  const [row] = await tx.insert(schema.customers).values({
    name: c.name, phone: c.phone, email: c.email || null,
    city: c.address?.city, state: c.address?.state, lastAddress: c.address,
    measurements: c.measurements, marketingOptIn: c.marketingOptIn ?? false,
  }).onConflictDoUpdate({
    target: schema.customers.phone,
    set: {
      name: c.name,
      email: sql`coalesce(${c.email || null}, ${schema.customers.email})`,
      city: sql`coalesce(${c.address?.city ?? null}, ${schema.customers.city})`,
      state: sql`coalesce(${c.address?.state ?? null}, ${schema.customers.state})`,
      lastAddress: c.address ? c.address : sql`${schema.customers.lastAddress}`,
      measurements: c.measurements ? c.measurements : sql`${schema.customers.measurements}`,
      updatedAt: new Date(),
    },
  }).returning({ id: schema.customers.id });
  return row.id;
}
