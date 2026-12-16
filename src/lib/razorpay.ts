import "server-only";
import crypto from "node:crypto";

const API = "https://api.razorpay.com/v1";

function creds() {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error("Razorpay keys are not configured");
  return { id, secret };
}

/** Razorpay API failure with its HTTP status, so checkout can report a precise reference. */
export class RazorpayError extends Error {
  constructor(public status: number, public reason: string) { super(`Razorpay order failed (${status || "network"}): ${reason}`); }
}

/** Admin system check: confirms the keys authenticate with Razorpay. Never returns the secret. */
export async function razorpayHealth(): Promise<{ ok: boolean; mode: string; detail: string }> {
  const id = process.env.RAZORPAY_KEY_ID ?? "", secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  const mode = id.startsWith("rzp_live_") ? "Live" : id.startsWith("rzp_test_") ? "Test" : id ? "Unknown key format" : "Not set";
  if (!id || !secret) return { ok: false, mode, detail: "RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing on the server" };
  if (id !== id.trim() || secret !== secret.trim()) return { ok: false, mode, detail: "A key has a leading/trailing space — re-paste it in Railway" };
  try {
    const res = await fetch(`${API}/orders?count=1`, { headers: { Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64") }, cache: "no-store" });
    if (res.ok) return { ok: true, mode, detail: "Keys accepted by Razorpay" };
    const body = (await res.json().catch(() => null)) as { error?: { description?: string } } | null;
    return { ok: false, mode, detail: `Razorpay said ${res.status}: ${body?.error?.description ?? res.statusText}` };
  } catch (e) {
    return { ok: false, mode, detail: `Could not reach Razorpay: ${(e as Error).message}` };
  }
}

export const razorpayEnabled = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export async function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  const { id, secret } = creds();
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64") },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes }),
    cache: "no-store",
  }).catch((e: Error) => { throw new RazorpayError(0, `network: ${(e.cause as Error)?.message ?? e.message}`); });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { description?: string } } | null;
    throw new RazorpayError(res.status, body?.error?.description ?? res.statusText);
  }
  return (await res.json()) as { id: string; amount: number; currency: string };
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = crypto.createHmac("sha256", creds().secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const s = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!s) return false;
  const expected = crypto.createHmac("sha256", s).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}
