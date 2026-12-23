export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function slugify(input: string) {
  return input.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** Normalise an Indian mobile to 10 digits. Returns null when invalid. */
export function normalizePhone(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** Overseas numbers: kept in international form (+ and 8–15 digits). Indian numbers use normalizePhone. */
export function normalizeIntlPhone(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^00/, "");
  return /^\d{8,15}$/.test(d) ? `+${d}` : null;
}

export function formatINR(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
}

export const toPaise = (rupees: number) => Math.round(rupees * 100);

export function formatDate(d: Date | string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}

export function formatDateTime(d: Date | string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(d));
}

export const orderNumber = (n: number) => `STB-${1000 + n}`;

export function whatsappLink(number: string, text: string) {
  const d = number.replace(/\D/g, "");
  return `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}`;
}
