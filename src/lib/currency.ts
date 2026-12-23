/** Display currencies for overseas visitors. Prices are stored and charged in INR; other currencies are shown as approximations. */
export const CURRENCIES = ["INR", "USD", "SGD", "AED", "GBP", "EUR", "AUD", "CAD", "MYR", "QAR", "SAR", "KWD", "OMR", "BHD", "NZD", "LKR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_LABEL: Record<Currency, string> = {
  INR: "₹ INR", USD: "$ USD", SGD: "S$ SGD", AED: "AED", GBP: "£ GBP", EUR: "€ EUR", AUD: "A$ AUD", CAD: "C$ CAD",
  MYR: "RM MYR", QAR: "QAR", SAR: "SAR", KWD: "KWD", OMR: "OMR", BHD: "BHD", NZD: "NZ$ NZD", LKR: "LKR",
};

/** ISO country → currency (countries without their own entry fall back to USD outside India). */
export const COUNTRY_CURRENCY: Record<string, Currency> = {
  IN: "INR", US: "USD", SG: "SGD", AE: "AED", GB: "GBP", AU: "AUD", CA: "CAD", MY: "MYR", QA: "QAR", SA: "SAR", KW: "KWD",
  OM: "OMR", BH: "BHD", NZ: "NZD", LK: "LKR",
  DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", IE: "EUR", BE: "EUR", AT: "EUR", PT: "EUR", FI: "EUR", GR: "EUR", LU: "EUR",
};

/** Used when the country header isn't available: the browser's time zone is a good-enough hint. */
export const TIMEZONE_CURRENCY: Record<string, Currency> = {
  "Asia/Kolkata": "INR", "Asia/Calcutta": "INR", "Asia/Singapore": "SGD", "Asia/Dubai": "AED", "Europe/London": "GBP",
  "Asia/Kuala_Lumpur": "MYR", "Asia/Qatar": "QAR", "Asia/Riyadh": "SAR", "Asia/Kuwait": "KWD", "Asia/Muscat": "OMR",
  "Asia/Bahrain": "BHD", "Asia/Colombo": "LKR", "Pacific/Auckland": "NZD",
};

export function currencyForCountry(country?: string | null): Currency | null {
  if (!country || country === "XX" || country === "T1") return null;
  return COUNTRY_CURRENCY[country.toUpperCase()] ?? "USD";
}

export function currencyForTimeZone(tz?: string): Currency {
  if (!tz) return "INR";
  if (TIMEZONE_CURRENCY[tz]) return TIMEZONE_CURRENCY[tz];
  if (tz.startsWith("Australia/")) return "AUD";
  if (tz.startsWith("America/")) return /Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Montreal|Regina|St_Johns/.test(tz) ? "CAD" : "USD";
  if (tz.startsWith("Europe/")) return "EUR";
  return "INR";
}

/** Formats an amount held in paise in the given currency (rate = units of that currency per 1 INR). */
export function formatMoney(paise: number, currency: Currency, rate: number) {
  const value = (paise / 100) * (currency === "INR" ? 1 : rate);
  const whole = currency === "INR" ? paise % 100 === 0 : false;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", {
    style: "currency", currency, currencyDisplay: currency === "INR" || currency === "USD" || currency === "GBP" || currency === "EUR" ? "narrowSymbol" : "code",
    maximumFractionDigits: whole ? 0 : 2, minimumFractionDigits: whole ? 0 : currency === "INR" ? 0 : 2,
  }).format(value);
}
