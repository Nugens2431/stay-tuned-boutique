/**
 * Applies the client's confirmed content (Dec 2026) to the live database:
 *   npm run db:content
 * - Website content: hero slides, contact details, offers strip, About page & journey, policies, shipping note, SEO.
 *   Other content (banners, testimonials, social links, email, hours, size chart) is left as it is.
 * - Products:
 *   · Maxi dresses, Anarkalis, suit sets, kurtis, embroidered dresses → “Custom add-ons” (feeding zip, padded, cancan,
 *     double layer cancan) + customization box. Sizes XXXS–5XL are added only where a product has no sizes yet.
 *   · Sarees → Size dropdown (unstitched / 32–38 non padded or padded) + “Add on” (wrap on saree → waist & height, falls).
 *   Kids wear and dress materials are not touched. Safe to re-run.
 */
import "./load-env.mjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
import pg from "pg";
import * as schema from "../src/db/schema";
import type { CustomOptionGroup } from "../src/db/schema";
import { CLIENT_HERO, CLIENT_ABOUT, CLIENT_ANNOUNCEMENTS, CLIENT_BRAND_INTRO_BODY, CLIENT_CONTACT, CLIENT_POLICIES, CLIENT_SEO, CLIENT_SHIPPING_NOTE } from "../src/lib/site-content";
import { DRESS_ADDONS, DRESS_SIZES, SAREE_OPTIONS } from "../src/lib/option-presets";

const url = process.env.DATABASE_URL!;
if (!url) throw new Error("DATABASE_URL is not set (check .env.local)");
const pool = new pg.Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
const db = drizzle(pool, { schema });

const DRESS_CATEGORIES = ["maxi-dresses", "anarkalis", "suit-sets", "kurtis", "embroidered-dresses"];
const SAREE_CATEGORIES = ["sarees"];
/** Older option groups these presets replace. */
const OLD_DRESS_GROUPS = new Set(["Custom add-ons", "Padding", "Zip"]);
const OLD_SAREE_GROUPS = new Set(["Blouse", "Blouse size", "Padding", "Falls", "Wrap on saree", "Waist", "Height", "Size", "Add on"]);

type Obj = Record<string, unknown>;

async function updateSettings() {
  const row = await db.query.siteSettings.findFirst({ where: eq(schema.siteSettings.key, "site") });
  const cur = (row?.value ?? {}) as Obj;
  const pick = (k: string) => (cur[k] && typeof cur[k] === "object" ? (cur[k] as Obj) : {});

  const value = {
    ...cur,
    hero: { slides: CLIENT_HERO },
    announcement: { ...pick("announcement"), enabled: true, text: "", messages: CLIENT_ANNOUNCEMENTS },
    contact: { email: "", hours: "", mapEmbedUrl: "", ...pick("contact"), ...CLIENT_CONTACT },
    about: { ...pick("about"), eyebrow: CLIENT_ABOUT.eyebrow, title: CLIENT_ABOUT.title, intro: CLIENT_ABOUT.intro, milestones: CLIENT_ABOUT.milestones },
    brandIntro: { ...pick("brandIntro"), body: CLIENT_BRAND_INTRO_BODY },
    shipping: { flatRate: 0, freeAbove: 0, ...pick("shipping"), note: CLIENT_SHIPPING_NOTE },
    policies: { ...pick("policies"), ...CLIENT_POLICIES },
    seo: { ...pick("seo"), ...CLIENT_SEO },
  };
  // getSettings() fills any section that is still missing from its defaults
  await db.insert(schema.siteSettings).values({ key: "site", value: value as never })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: { value: value as never, updatedAt: new Date() } });
  console.log("✓ website content: contact, offers strip, About, policies, shipping note, SEO");
}

function withGroups(existing: CustomOptionGroup[], replace: Set<string>, add: CustomOptionGroup[]) {
  return [...add, ...existing.filter((g) => !replace.has(g.name))];
}

async function updateProducts() {
  const cats = await db.query.categories.findMany({ where: inArray(schema.categories.slug, [...DRESS_CATEGORIES, ...SAREE_CATEGORIES]) });
  const catSlug = new Map(cats.map((c) => [c.id, c.slug]));
  if (!cats.length) return console.log("• no matching categories — run npm run setup first");
  const products = await db.query.products.findMany({ where: inArray(schema.products.categoryId, cats.map((c) => c.id)) });

  for (const p of products) {
    const slug = catSlug.get(p.categoryId!)!;
    if (SAREE_CATEGORIES.includes(slug)) {
      await db.update(schema.products).set({
        customOptions: withGroups(p.customOptions, OLD_SAREE_GROUPS, SAREE_OPTIONS), updatedAt: new Date(),
      }).where(eq(schema.products.id, p.id));
      console.log(`✓ saree options   ${p.name}${p.status !== "active" ? ` (${p.status})` : ""}`);
    } else {
      const sizes = p.sizes.length ? p.sizes : DRESS_SIZES;
      await db.update(schema.products).set({
        sizes, soldOutSizes: p.soldOutSizes.filter((s) => sizes.includes(s)), allowNote: true,
        customOptions: withGroups(p.customOptions, OLD_DRESS_GROUPS, [DRESS_ADDONS]), updatedAt: new Date(),
      }).where(eq(schema.products.id, p.id));
      console.log(`✓ dress add-ons   ${p.name}${p.sizes.length ? "" : " + sizes XXXS–5XL"}${p.status !== "active" ? ` (${p.status})` : ""}`);
    }
  }
}

async function main() {
  await updateSettings();
  await updateProducts();
  console.log("\nDone. Changes appear on the live site within ~5 minutes (or redeploy to see them immediately).");
}

main().then(() => pool.end()).catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
