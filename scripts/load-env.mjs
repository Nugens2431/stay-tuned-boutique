// Loads .env.local / .env for CLI scripts (Next.js loads them itself for the app).
// Existing environment variables (e.g. on Railway) always win.
import fs from "node:fs";
for (const f of [".env.local", ".env"]) {
  if (fs.existsSync(f) && typeof process.loadEnvFile === "function") process.loadEnvFile(f);
}
