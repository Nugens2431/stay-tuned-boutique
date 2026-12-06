import "server-only";

/** Sends email through Resend when RESEND_API_KEY is set. Never throws — email must not break checkout. */
export async function sendEmail(to: string | string[], subject: string, html: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html }),
    });
  } catch (e) {
    console.error("[email] send failed", e);
  }
}

export function emailShell(title: string, body: string) {
  return `<div style="background:#F4EDE1;padding:32px 0;font-family:Arial,sans-serif"><div style="max-width:560px;margin:0 auto;background:#fff;border-top:3px solid #D6B66C">
  <div style="background:#06464E;color:#F4EDE1;padding:20px 28px;font-family:Georgia,serif;font-size:20px">Stay Tuned Boutique</div>
  <div style="padding:28px;color:#1d2b2d;font-size:14px;line-height:1.6"><h2 style="font-family:Georgia,serif;color:#06464E;font-weight:normal;margin:0 0 12px">${title}</h2>${body}</div></div></div>`;
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
