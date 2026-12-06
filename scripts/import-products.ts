/**
 * Loads the client's first product batch (Dec 2026) and removes the demo products.
 *   npm run db:import
 * Insert-only and safe to re-run: products that already exist (matched by URL slug) are left untouched,
 * so edits made in the admin panel are never overwritten.
 * - Products without a confirmed price are imported as DRAFT (hidden) — set the price in Admin → Products, then publish.
 * - Saree and Blouse items/categories are imported UNPUBLISHED until the client confirms they belong on the
 *   Maxi Dress website (publish them from Admin → Categories / Products).
 */
import "./load-env.mjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, eq, like, inArray } from "drizzle-orm";
import pg from "pg";
import * as schema from "../src/db/schema";
import type { CustomOptionGroup } from "../src/db/schema";

const url = process.env.DATABASE_URL!;
const pool = new pg.Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
const db = drizzle(pool, { schema });
const R = (rupees: number) => rupees * 100;
const img = (slug: string, n: number) => Array.from({ length: n }, (_, i) => `/products/${slug}-${i + 1}.jpg`);

const NEW_CATEGORIES = [
  { name: "Maxi Dresses", slug: "maxi-dresses", description: "Customised maxi dresses — choose your size, padding and zip, or share your measurements for a fit made for you.", sortOrder: -1, imageUrl: "/products/lime-silk-anarkali-dupatta-1.jpg", seoTitle: "Custom Maxi Dresses for Women", seoDescription: "Handcrafted, customised maxi dresses from Stay Tuned Boutique — your size, padding and zip, or made to your measurements." },
  { name: "Sarees", slug: "sarees", isActive: false, description: "Handloom and designer sarees, with optional stitched blouse and finishing.", sortOrder: 0, imageUrl: "/products/kanchi-cotton-saree-1.jpg" },
  { name: "Suit Sets", slug: "suit-sets", description: "Three-piece kurta, pant and dupatta sets in cotton, muslin, chanderi and silk.", sortOrder: 1, imageUrl: "/products/cream-floral-silk-suit-lavender-dupatta-1.jpg" },
  { name: "Kids Wear", slug: "kids-wear", description: "Festive and everyday traditional wear for little ones — including mother–daughter matching sets.", sortOrder: 6, imageUrl: "/products/kids-lime-pleated-skirt-set-1.jpg" },
  { name: "Blouses", slug: "blouses", isActive: false, description: "Designer and made-to-measure blouses — choose “Stitch blouse” for a fit made for you.", sortOrder: 2, imageUrl: "/products/kanchi-cotton-saree-3.jpg" },
  { name: "Dress Materials", slug: "dress-materials", description: "Unstitched fabric sets — get them stitched your way.", sortOrder: 7, imageUrl: "/products/purple-floral-dress-material-1.jpg" },
];
const CATEGORY_IMAGES: Record<string, string> = {
  kurtis: "/products/black-pichwai-painted-kurta-1.jpg",
  anarkalis: "/products/maroon-silk-anarkali-set-1.jpg",
  "embroidered-dresses": "/products/olive-silk-embroidered-kurta-set-1.jpg",
  "traditional-outfits": "/products/lavender-floral-half-saree-1.jpg",
  "custom-wear": "/products/kanchi-cotton-saree-3.jpg",
};

const XS_2XL = ["XS", "S", "M", "L", "XL", "XXL"];
const XS_3XL = [...XS_2XL, "3XL"];

const STITCH = "Stitch blouse";
const WRAP = "Wrap on saree (+15 days)";
const SAREE_OPTIONS: CustomOptionGroup[] = [
  { name: "Blouse", required: true, type: "chips",
    choices: [{ label: "Unstitched blouse piece", priceDelta: 0 }, { label: STITCH, priceDelta: R(1400) }] },
  // opens when "Stitch blouse" is clicked
  { name: "Blouse size", required: true, type: "chips", showIf: { group: "Blouse", choice: STITCH },
    hint: "Need another size or a custom fit? Add your measurements in the customisation box.",
    choices: ["32", "34", "36", "38"].map((s) => ({ label: s, priceDelta: 0 })) },
  { name: "Padding", required: true, type: "chips", showIf: { group: "Blouse", choice: STITCH },
    choices: [{ label: "Non-padded", priceDelta: 0 }, { label: "Padded", priceDelta: R(250) }] },
  { name: "Falls", required: false, type: "chips", hint: "Charged extra — our team will confirm the amount before dispatch.",
    choices: [{ label: "Add falls", priceDelta: 0 }] },
  { name: "Wrap on saree", required: false, type: "chips", hint: "Pre-draped and ready to wear. Charges are confirmed by our designer.",
    choices: [{ label: WRAP, priceDelta: 0 }] },
  // open when "Wrap on saree" is clicked — values to be supplied by the client (shown as text boxes until then)
  { name: "Waist", required: true, type: "select", placeholder: "Select waist (inches)", showIf: { group: "Wrap on saree", choice: WRAP }, choices: [] },
  { name: "Height", required: true, type: "select", placeholder: "Select height", showIf: { group: "Wrap on saree", choice: WRAP }, choices: [] },
];

type Item = {
  slug: string; name: string; cat: string; price: number | null; images: number; status?: "active" | "draft";
  short: string; description: string; details: string[]; fabric?: string; occasion?: string;
  sizes?: string[]; stock?: number; madeToOrder?: boolean; customOptions?: CustomOptionGroup[]; custom?: boolean; featured?: boolean;
};

const SILK_UNSTITCHED = (look: string): Pick<Item, "price" | "short" | "description" | "details" | "fabric" | "sizes" | "madeToOrder" | "custom"> => ({
  price: 1800, fabric: "Silk", sizes: [], madeToOrder: true, custom: false,
  short: `Silk fabric in this design — sold as unstitched material.`,
  description: `${look}\n\nThis design comes as unstitched silk material. Want it stitched? Tap “Talk to a designer” or write your request in the customisation box and we’ll confirm the stitching details and charges.`,
  details: ["Fabric: Silk", "Type: Unstitched material", "Stitching: Available on request"],
});

const ITEMS: Item[] = [
  { slug: "kanchi-cotton-saree", name: "Pure Kanchi Cotton Saree", cat: "sarees", price: 2500, images: 3, stock: 7, status: "draft", // pending: saree section decision
    fabric: "Kanchi cotton", short: "Mint-and-rose striped Kanchi cotton saree with a rich maroon temple border — add a stitched blouse made for you.",
    description: "A classic pure Kanchi cotton saree in soft mint and rose stripes, finished with a deep maroon border and woven temple motifs.\n\nBuy it with the unstitched blouse piece, or let us stitch the blouse to your size — padded on request.",
    details: ["Fabric: Pure Kanchi cotton", "Blouse: Unstitched piece included; stitching +₹1,400", "Padding: +₹250 (stitched blouse)", "Falls: available at extra cost", "Wrap on saree: available (+15 days)"],
    customOptions: SAREE_OPTIONS, custom: false },

  { slug: "chanderi-silk-suit-set", name: "Pure Chanderi Silk Suit Set", cat: "suit-sets", price: null, images: 4, sizes: XS_3XL, fabric: "Pure chanderi silk",
    short: "Three-piece pure chanderi silk set — printed kurta with lining, pants and a woven dupatta.",
    description: "A pure chanderi silk three-piece set in rich berry and indigo tones: a lined kurta, matching pants and a dupatta with a woven border.",
    details: ["Fabric: Pure chanderi silk", "Set: 3 pieces (kurta, pant, dupatta)", "Kurta: with lining", "Care: Hand wash recommended", "Sizes: XS to 3XL"] },
  { slug: "muslin-suit-set-mustard", name: "Mustard Muslin Suit Set", cat: "suit-sets", price: null, images: 1, sizes: XS_2XL, fabric: "Muslin",
    short: "Three-piece muslin set — mustard embroidered kurta with a deep green printed dupatta.",
    description: "A mustard muslin kurta with delicate embroidery at the neckline, paired with pants and a bottle-green floral dupatta.",
    details: ["Fabric: Muslin", "Set: 3 pieces", "Sizes: XS to 2XL"] },
  { slug: "mulcotton-suit-set-kota-dupatta", name: "White Floral Mulcotton Set with Kota Dupatta", cat: "suit-sets", price: null, images: 1, sizes: XS_2XL, fabric: "Mulcotton",
    short: "Mulcotton kurta and pant in a white marigold print, with a sheer orange kota dupatta.",
    description: "A breezy white mulcotton kurta printed with marigold and leaf motifs, matching pants and a bright orange kota dupatta.",
    details: ["Fabric: Mulcotton top and pant", "Dupatta: Kota", "Sizes: XS to XXL"] },
  { slug: "mulcotton-suit-set-kalamkari-dupatta", name: "Navy Mulcotton Set with Kalamkari Dupatta", cat: "suit-sets", price: null, images: 1, sizes: XS_2XL, fabric: "Mulcotton",
    short: "Navy mulcotton kurta and pant with mirror detailing and a hand-block Kalamkari dupatta.",
    description: "A navy mulcotton kurta with mirror and thread detailing at the yoke, matching pants and a striped Kalamkari dupatta.",
    details: ["Fabric: Mul cotton top and pant", "Dupatta: Kalamkari", "Sizes: XS to 2XL"] },

  { slug: "beige-silk-suit-kalamkari-dupatta", name: "Beige Embroidered Silk Suit with Kalamkari Dupatta", cat: "suit-sets", images: 1, featured: false, ...SILK_UNSTITCHED("A beige silk kurta with a hand-embroidered yoke, styled with a dark Kalamkari dupatta.") },
  { slug: "olive-silk-embroidered-kurta-set", name: "Olive Embroidered Silk Kurta Set", cat: "embroidered-dresses", images: 1, ...SILK_UNSTITCHED("An olive A-line kurta with delicate neckline embroidery and matching straight pants.") },
  { slug: "pista-silk-embroidered-kurta-set", name: "Pista Green Embroidered Silk Kurta Set", cat: "embroidered-dresses", images: 1, ...SILK_UNSTITCHED("A soft pista-green kurta with fine embroidery at the neck and pockets, paired with straight pants.") },
  { slug: "maroon-silk-anarkali-set", name: "Maroon Silk Anarkali Set", cat: "anarkalis", images: 1, featured: true, ...SILK_UNSTITCHED("A flowing maroon Anarkali with embroidered panels, matching pants and a sheer dupatta.") },
  { slug: "white-floral-silk-suit-set", name: "Ivory Floral Silk Suit Set", cat: "suit-sets", images: 1, ...SILK_UNSTITCHED("An ivory kurta with pastel floral embroidery and a printed floral dupatta.") },
  { slug: "teal-silk-anarkali-set", name: "Teal Silk Anarkali Set", cat: "anarkalis", images: 1, featured: true, ...SILK_UNSTITCHED("A teal Anarkali with embroidered yoke and panels, styled with a sheer matching dupatta.") },
  { slug: "white-embroidered-kurta-striped-pants", name: "White Embroidered Kurta with Striped Pants", cat: "kurtis", images: 1, ...SILK_UNSTITCHED("A white kurta with black and gold neckline embroidery, paired with bold striped pants.") },
  { slug: "lavender-floral-half-saree", name: "Lavender Floral Half Saree", cat: "traditional-outfits", images: 1, ...SILK_UNSTITCHED("A half-saree look with a purple blouse, a floral printed skirt and a lavender silk drape.") },
  { slug: "kids-blue-skirt-top-set", name: "Girls’ Blue Skirt & Top Set", cat: "kids-wear", images: 1, ...SILK_UNSTITCHED("A playful blue skirt and top with butta motifs and a striped hem, for little girls.") },
  { slug: "mauve-silk-kurta-green-dupatta", name: "Mauve Embroidered Silk Kurta with Green Dupatta", cat: "suit-sets", images: 1, ...SILK_UNSTITCHED("A mauve silk kurta with scattered floral embroidery, styled with an emerald embroidered dupatta.") },
  { slug: "lime-silk-anarkali-dupatta", name: "Lime Green Silk Anarkali with Floral Dupatta", cat: "anarkalis", images: 2, featured: true, ...SILK_UNSTITCHED("A lime-green Anarkali with a buttoned yoke and an ivory floral dupatta — pairs with our girls’ lime skirt set for a mother–daughter look.") },
  { slug: "kids-lime-pleated-skirt-set", name: "Girls’ Lime Pleated Skirt Set", cat: "kids-wear", images: 2, ...SILK_UNSTITCHED("A lime pleated skirt with an ivory floral puff-sleeve top — the little-one match to our lime Anarkali.") },
  { slug: "black-pichwai-painted-kurta", name: "Black Pichwai Hand-Painted Kurta", cat: "kurtis", images: 1, ...SILK_UNSTITCHED("A black kurta with Pichwai-inspired lotus and cow motifs.") },
  { slug: "cream-floral-silk-suit-lavender-dupatta", name: "Cream Floral Silk Suit with Lavender Dupatta", cat: "suit-sets", images: 2, featured: true, ...SILK_UNSTITCHED("A cream kurta with soft floral prints, paired with a lavender-bordered lotus print dupatta.") },
  { slug: "lavender-check-saree-pompom", name: "Lavender Check Saree with Pom-Pom Border", cat: "sarees", images: 1, status: "draft", ...SILK_UNSTITCHED("A lavender gingham saree with embroidered florals and a playful pom-pom border.") },
  { slug: "purple-floral-dress-material", name: "Purple Floral Silk Dress Material", cat: "dress-materials", images: 1, ...SILK_UNSTITCHED("An unstitched set with an ivory embroidered kurta panel and a purple floral printed dupatta.") },
];

async function main() {
  await db.insert(schema.categories).values(NEW_CATEGORIES).onConflictDoNothing();
  for (const [slug, imageUrl] of Object.entries(CATEGORY_IMAGES)) {   // only replace the seed placeholder artwork
    await db.update(schema.categories).set({ imageUrl }).where(and(eq(schema.categories.slug, slug), like(schema.categories.imageUrl, "/placeholders/%")));
  }
  const cats = await db.query.categories.findMany();
  const catId = (slug: string) => { const c = cats.find((x) => x.slug === slug); if (!c) throw new Error(`Missing category ${slug}`); return c.id; };

  for (const it of ITEMS) {
    const values = {
      name: it.name, slug: it.slug, sku: `STB-${it.slug.slice(0, 12).toUpperCase()}`, categoryId: catId(it.cat),
      price: it.price ? R(it.price) : 0, compareAtPrice: null, stock: it.stock ?? 0, madeToOrder: it.madeToOrder ?? it.stock === undefined,
      leadTimeDays: null, sizes: it.sizes ?? [], colors: [], fabric: it.fabric ?? null, occasion: it.occasion ?? null,
      shortDescription: it.short, description: it.description, details: it.details.join("\n"),
      customOptions: it.customOptions ?? [], allowCustomMeasurements: it.custom ?? true,
      isFeatured: !!it.featured, isNewArrival: true,
      status: it.price ? (it.status ?? "active") : ("draft" as const),
    };
    const [row] = await db.insert(schema.products).values(values).onConflictDoNothing({ target: schema.products.slug }).returning({ id: schema.products.id });
    if (!row) { console.log(`= exists  ${it.name} (left unchanged)`); continue; }
    await db.insert(schema.productImages).values(img(it.slug, it.images).map((u, i) => ({ productId: row.id, url: u, alt: it.name, sortOrder: i })));
    console.log(`${values.status === "draft" ? "• draft " : "✓ active"}  ${it.name}${it.price ? ` — ₹${it.price}` : " — PRICE NEEDED"}${it.cat === "sarees" ? " (saree section — unpublished pending client decision)" : ""}`);
  }

  // remove the demo products created by the first seed
  const demos = await db.query.products.findMany({ where: like(schema.products.description, "%(Demo product%"), columns: { id: true } });
  if (demos.length) {
    const ids = demos.map((d) => d.id);
    const used = new Set((await db.select({ id: schema.orderItems.productId }).from(schema.orderItems).where(inArray(schema.orderItems.productId, ids))).map((r) => r.id));
    for (const id of ids) {
      if (used.has(id)) await db.update(schema.products).set({ status: "archived" }).where(eq(schema.products.id, id));
      else await db.delete(schema.products).where(eq(schema.products.id, id));
    }
    console.log(`✓ removed ${demos.length} demo products`);
  }
}

main().then(() => pool.end()).catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
