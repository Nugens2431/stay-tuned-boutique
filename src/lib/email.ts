import "server-only";
import type { Measurements } from "@/db/schema";
import { MEASUREMENT_FIELDS, SITE_URL } from "./site";
import { getSettings } from "./settings";

/**
 * Sends email through Resend (https://resend.com) when RESEND_API_KEY and EMAIL_FROM are set.
 * Never throws — email must never break checkout or a form submission.
 */
export async function sendEmail(to: string | string[], subject: string, html: string, opts: { replyTo?: string } = {}) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) { console.warn(`[email] skipped "${subject}" — RESEND_API_KEY / EMAIL_FROM not set`); return false; }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html, ...(opts.replyTo ? { reply_to: opts.replyTo } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) { console.error(`[email] ${res.status} sending "${subject}":`, await res.text()); return false; }
    return true;
  } catch (e) {
    console.error("[email] send failed", e);
    return false;
  }
}

/** Where boutique notifications go: ORDER_NOTIFY_EMAIL (comma-separated allowed), else the contact email in Admin → Website content. */
export async function notifyRecipients(): Promise<string[]> {
  const env = (process.env.ORDER_NOTIFY_EMAIL ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (env.length) return env;
  const { contact } = await getSettings().catch(() => ({ contact: { email: "" } }));
  return contact.email ? [contact.email] : [];
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const TEAL = "#06464E", GOLD = "#D6B66C", LINK = "#0B6B74";

export function emailShell(title: string, body: string) {
  return `<div style="background:#F4EDE1;padding:32px 12px;font-family:Arial,Helvetica,sans-serif"><div style="max-width:580px;margin:0 auto;background:#fff;border-top:3px solid ${GOLD}">
  <div style="background:${TEAL};padding:18px 28px"><img src="${SITE_URL}/brand/logo-white.png" alt="Stay Tuned Boutique" height="56" style="display:block;height:56px;width:auto;border:0"></div>
  <div style="padding:28px;color:#1d2b2d;font-size:14px;line-height:1.6"><h2 style="font-family:Georgia,serif;color:${TEAL};font-weight:normal;font-size:22px;margin:0 0 14px">${title}</h2>${body}</div>
  <div style="padding:16px 28px;border-top:1px solid #eee;color:#7a8486;font-size:12px">Stay Tuned Boutique · Madurai · <a href="${SITE_URL}" style="color:${LINK}">${SITE_URL.replace(/^https?:\/\//, "")}</a></div>
  </div></div>`;
}

/** Two-column details table; empty values are skipped. */
export function detailsTable(rows: [string, string | null | undefined][]) {
  const r = rows.filter(([, v]) => v && String(v).trim());
  if (!r.length) return "";
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:12px 0">${r.map(([k, v]) =>
    `<tr><td style="padding:7px 12px 7px 0;color:#7a8486;vertical-align:top;white-space:nowrap;border-bottom:1px solid #f0ebe1">${esc(k)}</td><td style="padding:7px 0;border-bottom:1px solid #f0ebe1;white-space:pre-line">${esc(String(v))}</td></tr>`).join("")}</table>`;
}

export function measurementsTable(m: Measurements | null | undefined) {
  if (!m) return "";
  const unit = (v: string) => (/^\d+(\.\d+)?$/.test(v) ? `${v}"` : v);
  return detailsTable([
    ...MEASUREMENT_FIELDS.map((f) => [f.label, m[f.key] ? unit(m[f.key]!) : ""] as [string, string]),
    ["Notes", m.notes],
  ]);
}

export const button = (href: string, label: string) =>
  `<p style="margin:22px 0 4px"><a href="${href}" style="display:inline-block;background:${TEAL};color:#F4EDE1;text-decoration:none;padding:11px 22px;font-size:12px;letter-spacing:2px;text-transform:uppercase">${label}</a></p>`;
