// Applies SQL migrations in ./drizzle. Safe to run on every deploy (already-applied migrations are skipped).
import "./load-env.mjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  // `prebuild` passes --if-configured so local builds without a database still work.
  if (process.argv.includes("--if-configured")) { console.warn("! DATABASE_URL not set — skipping migrations"); process.exit(0); }
  console.error("DATABASE_URL is not set"); process.exit(1);
}
const pool = new pg.Pool({ connectionString: url, max: 1, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  console.log("✓ migrations applied");
} catch (e) {
  console.error("✗ migration failed", e);
  process.exitCode = 1;
} finally {
  await pool.end();
}
