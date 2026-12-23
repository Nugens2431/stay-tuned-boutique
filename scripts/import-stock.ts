/**
 * Client's 18–23 Dec 2026 stock list (WhatsApp), plus the fixes she asked for:
 *   npm run db:stock
 * - Adds 111 new pieces (scripts/data/stock-dec2026.json). Each caption gave a price and the largest size,
 *   so sizes run from XS up to that size. Insert-only: existing slugs are left untouched.
 * - Updates 8 pieces already on the site to her latest price / size range, and adds her new photos to them.
 * - Older "unstitched silk" listings are ready-made: their wording is corrected (dress materials and sarees unchanged).
 * - Kids wear uses age sizes (1–2 years … 11–12 years).
 * Safe to re-run.
 */
import "./load-env.mjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import pg from "pg";
import { readFileSync } from "node:fs";
import * as schema from "../src/db/schema";
import { DRESS_ADDONS, KIDS_SIZES } from "../src/lib/option-presets";

const url = process.env.DATABASE_URL!;
if (!url) throw new Error("DATABASE_URL is not set (check .env.local)");
const pool = new pg.Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
const db = drizzle(pool, { schema });

const ALL = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL", "5XL"];
const upTo = (top: string) => { const i = ALL.indexOf(top); if (i < 0) throw new Error(`Unknown size ${top}`); return ALL.slice(0, i + 1); };
const LABEL: Record<string, string> = { XXL: "2XL", XXXL: "3XL" };
const range = (s: string[]) => (s.length > 1 ? `${s[0]} to ${LABEL[s.at(-1)!] ?? s.at(-1)}` : LABEL[s[0]] ?? s[0]);
const clip = (t: string, n: number) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n - 1)).replace(/[,·—\s]+$/, "") + "…");
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

type New = { slug: string; name: string; cat: "suit-sets" | "anarkalis" | "kurtis"; price: number; top: string; colors: string[]; fabric: string | null; images: string[]; ref: number };
type Upd = { slug: string; price: number; top: string; images: string[]; ref: number };
const data = JSON.parse(readFileSync(new URL("./data/stock-dec2026.json", import.meta.url), "utf8")) as { new: New[]; update: Upd[] };

const KIND: Record<New["cat"], string> = { "suit-sets": "suit set", anarkalis: "Anarkali", kurtis: "kurta" };

function copy(it: New, sizes: string[]) {
  const colour = it.colors.join(" and ").toLowerCase();
  const short = `${it.name} in ${colour}${it.fabric ? `, in ${it.fabric.toLowerCase()}` : ""}. Ready to wear in sizes ${range(sizes)}.`;
  const description = `A ${colour} ${KIND[it.cat]} from our latest collection${it.fabric ? `, in ${it.fabric.toLowerCase()}` : ""}. The photos show the actual piece.\n\n` +
    `Ready-made in sizes ${range(sizes)}. Add a feeding zip, padding or cancan, or tell us what you’d like changed in the customisation box. Not sure about the fit? Talk to our designer on WhatsApp before you order.`;
  const details = [...(it.fabric ? [`Fabric: ${it.fabric}`] : []), `Colour: ${it.colors.join(", ")}`, `Sizes: ${range(sizes)}`, "Type: Ready-made", "Add-ons: feeding zip, padding, cancan", "Customisation: available — or share your measurements"].join("\n");
  const kind = it.cat === "anarkalis" ? "Anarkali" : it.cat === "kurtis" ? "Kurta" : "Suit Set";
  const withKind = `${it.name} — ${kind}`;
  const title = it.name.toLowerCase().includes(kind.toLowerCase().split(" ")[0]) || withKind.length > 48 ? it.name : withKind;
  return { short, description, details, seoTitle: clip(title, 48), seoDescription: clip(`${inr(it.price)} · Sizes ${range(sizes)} · Custom add-ons. ${short}`, 158) };
}

async function addNew() {
  const cats = await db.query.categories.findMany({ where: inArray(schema.categories.slug, ["suit-sets", "anarkalis", "kurtis"]) });
  const catId = (s: string) => { const c = cats.find((x) => x.slug === s); if (!c) throw new Error(`Missing category ${s} — run npm run setup first`); return c.id; };
  await db.update(schema.categories).set({ isActive: true }).where(inArray(schema.categories.slug, ["suit-sets", "anarkalis", "kurtis"]));
  let added = 0;
  for (const it of data.new) {
    const sizes = upTo(it.top); const c = copy(it, sizes);
    const [row] = await db.insert(schema.products).values({
      name: it.name, slug: it.slug, sku: `STB-D26-${String(it.ref).padStart(3, "0")}`, categoryId: catId(it.cat),
      price: it.price * 100, compareAtPrice: null, stock: 0, madeToOrder: false, leadTimeDays: null,
      sizes, soldOutSizes: [], colors: it.colors, fabric: it.fabric, occasion: null,
      shortDescription: c.short, description: c.description, details: c.details,
      customOptions: [DRESS_ADDONS], allowCustomMeasurements: true, allowNote: true,
      isFeatured: false, isNewArrival: true, status: "active", seoTitle: c.seoTitle, seoDescription: c.seoDescription,
    }).onConflictDoNothing({ target: schema.products.slug }).returning({ id: schema.products.id });
    if (!row) continue;
    await db.insert(schema.productImages).values(it.images.map((f, i) => ({
      productId: row.id, url: `/products/${f}`, alt: `${it.name} — ${i === 0 ? "front view" : "detail"}`, sortOrder: i,
    })));
    added++;
  }
  console.log(`✓ ${added} new pieces added (${data.new.length - added} already there)`);
}

async function updateExisting() {
  for (const u of data.update) {
    const p = await db.query.products.findFirst({ where: eq(schema.products.slug, u.slug), with: { images: true } });
    if (!p) { console.log(`! not found ${u.slug}`); continue; }
    const sizes = upTo(u.top);
    await db.update(schema.products).set({ price: u.price * 100, sizes, soldOutSizes: p.soldOutSizes.filter((s) => sizes.includes(s)), madeToOrder: false, updatedAt: new Date() })
      .where(eq(schema.products.id, p.id));
    const have = new Set(p.images.map((i) => i.url));
    const add = u.images.map((f) => `/products/${f}`).filter((x) => !have.has(x));
    if (add.length) await db.insert(schema.productImages).values(add.map((url, i) => ({ productId: p.id, url, alt: `${p.name} — detail`, sortOrder: p.images.length + i })));
    console.log(`✓ updated ${p.name}: ${inr(u.price)}, ${range(sizes)}${add.length ? `, +${add.length} photo${add.length > 1 ? "s" : ""}` : ""}`);
  }
  // Her 9 Dec list had two "XS to 2XL, 3100" pieces and one "XS to L"; her new photos show the purple zari suit is the XS–L one.
  const pearl = await db.query.products.findFirst({ where: eq(schema.products.slug, "purple-pearl-yoke-tassel-suit-set") });
  if (pearl && pearl.sizes.join() === upTo("L").join()) {
    await db.update(schema.products).set({ sizes: upTo("XXL") }).where(eq(schema.products.id, pearl.id));
    console.log("✓ Purple Pearl-Yoke suit: XS to 2XL");
  }
}

/** Older listings said "unstitched silk material" but these are ready-made pieces. Only rewrites the original wording. */
async function readyMadeWording() {
  const keep = await db.query.categories.findMany({ where: inArray(schema.categories.slug, ["dress-materials", "sarees"]) });
  const kidsCat = await db.query.categories.findFirst({ where: eq(schema.categories.slug, "kids-wear") });
  const rows = await db.query.products.findMany({ where: keep.length ? notInArray(schema.products.categoryId, keep.map((c) => c.id)) : undefined });
  let n = 0;
  for (const p of rows) {
    const desc = p.description ?? "";
    if (!/unstitched/i.test(`${p.shortDescription} ${desc} ${p.details}`)) continue;
    const look = desc.split("\n\nThis design comes as unstitched")[0].trim();
    const kid = p.categoryId === kidsCat?.id;
    await db.update(schema.products).set({
      shortDescription: p.shortDescription?.includes("unstitched")
        ? kid ? "Ready-made kids outfit in this design — choose the size by age." : "Ready-made silk outfit in this design — choose your size, add-ons or changes."
        : p.shortDescription,
      description: desc.includes("This design comes as unstitched")
        ? kid
          ? `${look}\n\nThis is a ready-made piece. Choose the size by your child’s age, or tell us what you’d like changed in the customisation box.`
          : `${look}\n\nThis is a ready-made piece. Choose your size, add a feeding zip, padding or cancan, or tell us what you’d like changed in the customisation box.`
        : desc,
      details: (p.details ?? "").replace(/Type: Unstitched material/g, "Type: Ready-made").replace(/Stitching: Available on request/g, "Customisation: available"),
      madeToOrder: false, updatedAt: new Date(),
    }).where(eq(schema.products.id, p.id));
    n++;
  }
  console.log(`✓ ${n} listing${n === 1 ? "" : "s"} changed from “unstitched material” to ready-made`);
}

async function kidsAges() {
  const kids = await db.query.categories.findFirst({ where: eq(schema.categories.slug, "kids-wear") });
  if (!kids) return;
  const rows = await db.query.products.findMany({ where: eq(schema.products.categoryId, kids.id) });
  let n = 0;
  for (const p of rows) {
    if (p.sizes.some((s) => KIDS_SIZES.includes(s))) continue; // already age-sized (or set by hand)
    await db.update(schema.products).set({
      sizes: KIDS_SIZES, soldOutSizes: [],
      details: (p.details ?? "").replace(/Type: Unstitched material/g, "Type: Ready-made").replace(/\n?Sizes:[^\n]*/g, "") + `\nSizes: by age, ${KIDS_SIZES[0]} to ${KIDS_SIZES.at(-1)}`,
      updatedAt: new Date(),
    }).where(and(eq(schema.products.id, p.id), eq(schema.products.categoryId, kids.id)));
    n++;
  }
  console.log(`✓ ${n} kids piece${n === 1 ? "" : "s"} now sized by age (${KIDS_SIZES[0]} … ${KIDS_SIZES.at(-1)})`);
}

async function main() {
  await addNew();
  await updateExisting();
  await readyMadeWording();
  await kidsAges();
  console.log("\nDone. Pages refresh within ~5 minutes, or use Admin → Settings → Refresh website.");
}
main().then(() => pool.end()).catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
