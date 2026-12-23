/**
 * Option presets shared by the admin product form and the data scripts.
 * Prices are in paise. Everything stays editable per product in Admin → Products.
 */
import type { CustomOptionGroup } from "../db/schema";

const R = (rupees: number) => rupees * 100;

/** Dress / kurta / Anarkali / suit sizes (client reference, Dec 2026). */
export const DRESS_SIZES = ["XXXS", "XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL", "5XL"];
/** Kids wear is sized by age. */
export const KIDS_SIZES = ["1–2 Yrs", "2–3 Yrs", "3–4 Yrs", "4–5 Yrs", "5–6 Yrs", "6–7 Yrs", "7–8 Yrs", "8–9 Yrs", "9–10 Yrs", "10–11 Yrs", "11–12 Yrs"];

/** “Custom add-ons” — tick any. */
export const DRESS_ADDONS: CustomOptionGroup = {
  name: "Custom add-ons", required: false, type: "checkboxes",
  choices: [
    { label: "Feeding zip", priceDelta: R(200) },
    { label: "Padded", priceDelta: R(200) },
    { label: "Cancan", priceDelta: R(999) },
    { label: "Double layer cancan", priceDelta: R(1500) },
  ],
};

export const WRAP_ON_SAREE = "Wrap on saree (+15 days)";
const BLOUSE_STITCH = R(1400);
const PADDING = R(250);

const inchRange = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `${from + i}"`);
const heightRange = () => {
  const out: string[] = [];
  for (let t = 4 * 12 + 6; t <= 6 * 12; t++) out.push(`${Math.floor(t / 12)}'${t % 12}"`);
  return out;
};

/** Saree: one “Size” dropdown for the blouse + a “Wrap on saree” add-on that reveals waist & height. */
export const SAREE_OPTIONS: CustomOptionGroup[] = [
  { name: "Size", required: true, type: "select",
    hint: "Choose “Unstitched blouse” to receive the blouse piece, or pick your bust size to get it stitched.",
    choices: [
      { label: "Unstitched blouse", priceDelta: 0 },
      ...["32", "34", "36", "38"].flatMap((s) => [
        { label: `${s} – Non padded`, priceDelta: BLOUSE_STITCH },
        { label: `${s} – Padded`, priceDelta: BLOUSE_STITCH + PADDING },
      ]),
    ] },
  { name: "Add on", required: false, type: "checkboxes",
    hint: "Wrap on saree: pre-draped and ready to wear (adds about 15 days). Falls: our team confirms the charge before dispatch.",
    choices: [{ label: WRAP_ON_SAREE, priceDelta: 0 }, { label: "Saree falls", priceDelta: 0 }] },
  { name: "Waist", required: true, type: "select", placeholder: "Select waist", showIf: { group: "Add on", choice: WRAP_ON_SAREE },
    choices: inchRange(24, 50).map((label) => ({ label, priceDelta: 0 })) },
  { name: "Height", required: true, type: "select", placeholder: "Select height", showIf: { group: "Add on", choice: WRAP_ON_SAREE },
    choices: heightRange().map((label) => ({ label, priceDelta: 0 })) },
];
