/**
 * Public site address. Tolerates common hosting mistakes (missing https://, trailing slash, spaces, quotes)
 * so a mis-typed environment variable can never break the build.
 */
function normalizeSiteUrl(raw: string | undefined) {
  const v = (raw ?? "").trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
  if (!v) return "http://localhost:3000";
  const withProtocol = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    return new URL(withProtocol).origin;
  } catch {
    return "http://localhost:3000";
  }
}
export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
export const SITE_NAME = "Stay Tuned Boutique";

export const MEASUREMENT_FIELDS = [
  { key: "bust", label: "Bust" },
  { key: "waist", label: "Waist" },
  { key: "hip", label: "Hip" },
  { key: "height", label: "Height" },
  { key: "shoulder", label: "Shoulder" },
  { key: "armhole", label: "Armhole" },
  { key: "sleeveLength", label: "Sleeve length" },
  { key: "topLength", label: "Top / kurti length" },
  { key: "bottomLength", label: "Bottom length" },
  { key: "neckFront", label: "Front neck depth" },
  { key: "neckBack", label: "Back neck depth" },
] as const;

/** Countries offered at checkout (India first). Orders outside India are accepted; delivery time may vary. */
export const SHIP_COUNTRIES = ["India", "Singapore", "United Arab Emirates", "United States", "United Kingdom", "Malaysia", "Australia", "Canada", "Qatar", "Saudi Arabia", "Kuwait", "Oman", "Bahrain", "Sri Lanka", "New Zealand", "Germany", "France", "Netherlands", "Ireland"] as const;

export const INDIAN_STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
