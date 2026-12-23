import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pool?: Pool };

function makePool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return new Pool({
    connectionString: url,
    // Supabase's session pooler allows 15 clients in total. During `next build` several workers run at once
    // while the live site is still connected, so each build worker gets 2 and the running site 5.
    max: Number(process.env.DB_POOL_MAX ?? (process.env.NEXT_PHASE === "phase-production-build" ? 2 : 5)),
    idleTimeoutMillis: 10_000,        // drop idle sockets before Supabase/NAT does
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    ssl: url.includes("localhost") || url.includes("127.0.0.1") ? undefined : { rejectUnauthorized: false },
  });
}

const pool = globalForDb.pool ?? makePool();
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema });
export { schema };
