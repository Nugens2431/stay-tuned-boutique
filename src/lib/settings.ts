import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

import type { SizeChartTable } from "@/db/schema";
import { CLIENT_ABOUT, CLIENT_ANNOUNCEMENTS, CLIENT_BRAND_INTRO_BODY, CLIENT_CONTACT, CLIENT_POLICIES, CLIENT_SEO, CLIENT_SHIPPING_NOTE } from "./site-content";

export type HeroSlide = { eyebrow: string; title: string; subtitle: string; ctaLabel: string; ctaHref: string; image: string };
export type PromoBanner = {
  enabled: boolean; placement: "after-collections" | "before-latest"; theme: "dark" | "light";
  eyebrow: string; title: string; subtitle: string; ctaLabel: string; ctaHref: string; image: string;
};
export const POLICY_KEYS = ["shipping", "refund", "exchange", "privacy", "terms"] as const;
export type PolicyKey = (typeof POLICY_KEYS)[number];

export type SiteSettings = {
  /** Scrolling offer strip. `messages` scroll; `text` is the legacy single line (used when messages is empty). */
  announcement: { enabled: boolean; text: string; messages: string[] };
  hero: { slides: HeroSlide[] };
  brandIntro: { eyebrow: string; title: string; body: string; image: string };
  about: { eyebrow: string; title: string; intro: string; image: string; milestones: { year: string; title: string; body: string }[]; pillars: { title: string; body: string }[]; pricing: string };
  promos: PromoBanner[];
  contact: { phone: string; whatsapp: string; email: string; address: string; hours: string; mapEmbedUrl: string };
  social: { instagram: string; facebook: string; youtube: string };
  shipping: { flatRate: number; freeAbove: number; note: string };
  policies: Record<PolicyKey, string>;
  testimonials: { name: string; location: string; quote: string }[];
  sizeChart: SizeChartTable;
  seo: {
    title: string; description: string; keywords: string; foundingDate: string;
    /** Structured address for Google (local business listing). */
    address: { street: string; city: string; region: string; postalCode: string };
  };
};

/*
 * Defaults hold only client-confirmed facts (src/lib/site-content.ts). Social links, email, hours, shipping charges
 * and size measurements stay blank until the boutique enters them in Admin → Website content.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  announcement: { enabled: true, text: "", messages: CLIENT_ANNOUNCEMENTS },
  hero: {
    slides: [
      { eyebrow: "Made to measure", title: "Custom maxi dresses, designed around you", subtitle: "Handcrafted, comfortable and finished to your size and style.", ctaLabel: "Start a custom order", ctaHref: "/custom-orders", image: "/products/lime-silk-anarkali-dupatta-1.jpg" },
      { eyebrow: "The boutique edit", title: "Tradition, tailored to you", subtitle: "Suit sets, Anarkalis and embroidered pieces — premium fabrics, personal finish.", ctaLabel: "Shop the collection", ctaHref: "/shop", image: "/products/chanderi-silk-suit-set-1.jpg" },
    ],
  },
  brandIntro: {
    eyebrow: "Our story",
    title: "Handcrafted for you, finished with care",
    body: CLIENT_BRAND_INTRO_BODY,
    image: "/products/cream-floral-silk-suit-lavender-dupatta-2.jpg",
  },
  about: {
    ...CLIENT_ABOUT,
    image: "/products/cream-floral-silk-suit-lavender-dupatta-1.jpg",
    pillars: [
      { title: "Handcrafted", body: "Each piece is cut, stitched and finished by hand, so the details are never an afterthought." },
      { title: "Premium quality", body: "Fabrics and finishes are chosen for how they look, feel and last." },
      { title: "Comfort first", body: "Breathable fabrics and easy, flattering silhouettes — made to be worn and enjoyed all day." },
      { title: "Made your way", body: "Choose your size, padding, zip and other details, or share your measurements for a fit that’s truly yours." },
    ],
    pricing: "Clear pricing on every piece. Pick a ready design, an unstitched fabric kit to be stitched your way, or a fully custom outfit — and chat with us on WhatsApp whenever you need help choosing.",
  },
  promos: [
    { enabled: true, placement: "after-collections", theme: "dark", eyebrow: "Customised for you", title: "Your maxi dress, your way", subtitle: "Pick your size, padding and zip — or share your measurements. Handcrafted to order.", ctaLabel: "Customise now", ctaHref: "/custom-orders", image: "/products/teal-silk-anarkali-set-1.jpg" },
    { enabled: false, placement: "before-latest", theme: "light", eyebrow: "Limited offer", title: "", subtitle: "", ctaLabel: "Shop now", ctaHref: "/shop", image: "/products/maroon-silk-anarkali-set-1.jpg" },
  ],
  contact: { ...CLIENT_CONTACT, email: "", hours: "", mapEmbedUrl: "" },
  social: { instagram: "", facebook: "", youtube: "" },
  shipping: { flatRate: 0, freeAbove: 0, note: CLIENT_SHIPPING_NOTE },
  policies: CLIENT_POLICIES,
  testimonials: [],
  sizeChart: { columns: ["Size", "Bust", "Waist", "Hip"], rows: [], note: "All measurements are in inches." },
  seo: CLIENT_SEO,
};

function merge<T>(base: T, over: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(over) ? over : base) as T;
  if (base && typeof base === "object") {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    if (over && typeof over === "object") {
      for (const k of Object.keys(out)) out[k] = merge(out[k], (over as Record<string, unknown>)[k]);
    }
    return out as T;
  }
  return (over === undefined || over === null ? base : over) as T;
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const row = await db.query.siteSettings.findFirst({ where: eq(schema.siteSettings.key, "site") });
    const merged = merge(DEFAULT_SETTINGS, row?.value);
    // migrate the v1 size chart shape ({ rows: [{ size, bust, waist, hip }] }) to a table
    const rows = merged.sizeChart.rows as unknown[];
    if (rows.length && !Array.isArray(rows[0])) {
      merged.sizeChart = { columns: ["Size", "Bust", "Waist", "Hip"], note: merged.sizeChart.note,
        rows: (rows as { size: string; bust: string; waist: string; hip: string }[]).map((r) => [r.size, r.bust, r.waist, r.hip]) };
    }
    if (!merged.sizeChart.columns?.length) merged.sizeChart.columns = DEFAULT_SETTINGS.sizeChart.columns;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function saveSettings(value: SiteSettings) {
  await db.insert(schema.siteSettings).values({ key: "site", value })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: { value, updatedAt: new Date() } });
}
