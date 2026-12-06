import "server-only";
import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ALLOWED = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["image/avif", "avif"]]);
export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

export class UploadError extends Error {}

/**
 * Stores an image in Supabase Storage (public bucket) when configured.
 * Falls back to /public/uploads in development (or when ALLOW_LOCAL_UPLOADS=true on a server with a persistent disk).
 * Do not use the fallback on Railway — its disk is wiped on every deploy.
 */
export async function uploadImage(file: File, folder: "products" | "categories" | "content" | "enquiries") {
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new UploadError("Only JPG, PNG, WebP or AVIF images are allowed.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Images must be under 6 MB.");
  const name = `${folder}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_BUCKET ?? "media";
  if (url && key) {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${name}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": file.type, "Cache-Control": "31536000", "x-upsert": "false" },
      body: bytes,
    });
    if (!res.ok) throw new UploadError(`Upload failed: ${await res.text()}`);
    return `${url}/storage/v1/object/public/${bucket}/${name}`;
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "true") {
    throw new UploadError("Image storage is not configured (set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).");
  }
  const dest = path.join(process.cwd(), "public", "uploads", name);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return `/uploads/${name}`;
}
