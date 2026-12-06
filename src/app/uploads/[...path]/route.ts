import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Serves images uploaded to local disk (development, or ALLOW_LOCAL_UPLOADS=true on a server with a persistent disk).
 * Next.js only serves /public files that existed at build time, so runtime uploads need this route.
 * When Supabase Storage is configured, uploads use Supabase URLs and this route is never hit.
 */
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };
const ROOT = path.join(process.cwd(), "public", "uploads");

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const file = path.join(ROOT, ...parts);
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!file.startsWith(ROOT + path.sep) || !type) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(file);
    return new Response(new Uint8Array(data), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
