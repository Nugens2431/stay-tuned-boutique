/**
 * Adds the client's Dec 2026 collection (21 suit & Anarkali sets, prices and sizes from the client's WhatsApp list).
 *   npm run db:collection
 * Insert-only and safe to re-run: products that already exist (matched by URL slug) are left untouched,
 * so later edits in the admin panel are never overwritten.
 * Fabric is only stated where the client confirmed it (kota). Everything else describes what the photos show.
 */
import "./load-env.mjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, eq, inArray } from "drizzle-orm";
import pg from "pg";
import * as schema from "../src/db/schema";
import { DRESS_ADDONS } from "../src/lib/option-presets";

const url = process.env.DATABASE_URL!;
if (!url) throw new Error("DATABASE_URL is not set (check .env.local)");
const pool = new pg.Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
const db = drizzle(pool, { schema });

const ALL = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL", "5XL"];
const upTo = (last: string) => ALL.slice(0, ALL.indexOf(last) + 1);
const LABEL: Record<string, string> = { XXL: "2XL", XXXL: "3XL" };
const range = (s: string[]) => `${s[0]} to ${LABEL[s.at(-1)!] ?? s.at(-1)}`;

type Item = {
  slug: string; name: string; cat: "suit-sets" | "anarkalis"; price: number; sizes: string[]; images: number;
  colors: string[]; short: string; look: string; set: string; fabric?: string; occasion: string; featured?: boolean;
  /** alt text for each photo, in order */
  alts: string[];
};

const I: Item[] = [
  { slug: "ivory-floral-applique-suit-set", name: "Ivory Floral Appliqué Suit Set", cat: "suit-sets", price: 3950, sizes: upTo("XXXL"), images: 3, featured: true,
    colors: ["Ivory", "Gold"], occasion: "Festive, weddings",
    short: "Shimmering ivory kurta with pastel 3D floral appliqué and a beaded yoke, with pants and a scalloped floral dupatta.",
    look: "A luminous ivory kurta with a gold sheen, finished with hand-placed pastel floral appliqué, a beaded neckline and a pearl-and-bead placket. The matching dupatta carries the same blooms and a delicate scalloped edge.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with dupatta", "beaded neckline and floral appliqué", "scalloped dupatta with floral appliqué"] },
  { slug: "coral-rose-jewelled-yoke-suit-set", name: "Coral Rose Jewelled-Yoke Suit Set", cat: "suit-sets", price: 2500, sizes: upTo("XXL"), images: 3,
    colors: ["Coral", "Rose"], occasion: "Festive, parties",
    short: "Coral-rose kurta with a sequinned, stone-studded yoke, matching pants and a scalloped beaded dupatta.",
    look: "A coral-rose kurta with a soft crinkled sheen and a yoke worked in silver sequins, zardozi vines, pearls and coloured stones. Paired with matching pants and a sheer dupatta with a beaded scalloped border.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with dupatta", "jewelled yoke with sequins, pearls and stones", "scalloped beaded dupatta and pants"] },
  { slug: "rust-applique-leheriya-suit-set", name: "Rust Appliqué Suit Set with Leheriya Dupatta", cat: "suit-sets", price: 2300, sizes: upTo("XXL"), images: 3,
    colors: ["Rust", "White"], occasion: "Daywear, festive",
    short: "Rust kurta with white floral appliqué and a scalloped neckline, paired with pants and a leheriya-print dupatta.",
    look: "A rust kurta with a scalloped sweetheart neckline and crisp white appliqué branches and blossoms across the body and sleeves. The sheer leheriya-print dupatta is finished with tassels.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with leheriya dupatta", "scalloped neckline and white appliqué", "dupatta with tassels and pants"] },
  { slug: "lavender-velvet-paisley-suit-set", name: "Lavender Velvet-Paisley Suit Set", cat: "suit-sets", price: 2200, sizes: upTo("5XL"), images: 3,
    colors: ["Lavender", "Maroon"], occasion: "Festive, parties",
    short: "Lavender kurta with maroon velvet paisleys and zardozi florals, a beaded placket, pants and a shimmer dupatta.",
    look: "A soft lavender kurta with bold maroon velvet paisleys outlined in zardozi, scattered sequin buttis and a richly beaded placket. Comes with matching pants and a shimmering lavender dupatta — available all the way up to 5XL.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with dupatta", "beaded placket and sequin buttis", "velvet paisley embroidery and pants"] },
  { slug: "peach-sequin-suit-painted-dupatta", name: "Peach Sequin Suit Set with Painted Dupatta", cat: "suit-sets", price: 3950, sizes: upTo("XXXL"), images: 3, featured: true,
    colors: ["Peach", "Cream"], occasion: "Festive, weddings",
    short: "Peach kurta with a sequinned placket and hem border, pants and a cream dupatta with painted paisleys and a cutwork edge.",
    look: "A glowing peach kurta with a sparkling sequin-and-stone neckline, a chevron placket, a beaded leaf motif and a shimmering hem border. The cream dupatta is hand-painted with pink and mustard paisley florals and edged with embroidered cutwork.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with painted dupatta", "sequinned neckline and placket", "hand-painted paisley dupatta and hem border"] },
  { slug: "indigo-madder-print-kota-suit-set", name: "Indigo & Madder Print Kota Suit Set", cat: "suit-sets", price: 2700, sizes: upTo("XXL"), images: 3,
    colors: ["Indigo", "Madder red", "Black"], fabric: "Kota", occasion: "Daywear, office",
    short: "Kota suit set with an indigo-and-madder chevron print, black pants and a red floral-jaal dupatta.",
    look: "An easy, breathable kota kurta in a deep indigo and madder-red chevron print with a printed V-neck placket. Styled with black pants and a vivid red kota dupatta printed with a floral jaal and a chevron border.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with red dupatta", "printed V-neckline and placket", "chevron print kurta, dupatta border and black pants"] },
  { slug: "lime-yellow-pure-kota-suit-set", name: "Lime Yellow Pure Kota Suit Set", cat: "suit-sets", price: 2700, sizes: upTo("XXL"), images: 2,
    colors: ["Lime yellow", "Pink"], fabric: "Pure kota", occasion: "Daywear, haldi, festive",
    short: "Pure kota lime-yellow kurta with pink piping, sequin and French-knot neckline, fabric buttons and a striped kota dupatta.",
    look: "A cheerful lime-yellow kurta in pure kota, with pink piping, delicate sequin and French-knot work around the neckline and covered fabric buttons down the placket. Paired with matching pants and a striped kota dupatta with a floral border.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with striped kota dupatta", "pink piping, sequins and fabric buttons at the neckline"] },
  { slug: "red-zari-stripe-suit-gota-dupatta", name: "Red Zari-Stripe Suit with Gota Dupatta", cat: "suit-sets", price: 3100, sizes: upTo("XXL"), images: 2,
    colors: ["Red", "Gold"], occasion: "Festive, weddings",
    short: "Red V-neck kurta in gold and silver zari stripes with pants and a red dupatta featuring gota roundels and a scalloped border.",
    look: "A rich red V-neck kurta woven with gold and silver zari stripes. The sheer red dupatta is finished with ornate gota-patti roundels and a scalloped gota border.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with gota dupatta", "zari stripes and gota roundel dupatta"] },
  { slug: "lime-cow-motif-anarkali-set", name: "Lime Anarkali with Embroidered Cow Motif", cat: "anarkalis", price: 2400, sizes: upTo("XL"), images: 2,
    colors: ["Lime"], occasion: "Festive, haldi",
    short: "Pleated lime Anarkali with a hand-embroidered yoke — a Pichwai-inspired cow, French-knot trees and mirror work — with pants and dupatta.",
    look: "A pleated lime Anarkali whose yoke tells a little story: a Pichwai-inspired cow in red, surrounded by French-knot trees, tiny florals and mirror work. Finished with a lace hem and paired with matching pants and a softly embroidered dupatta.",
    set: "Anarkali, pants and dupatta",
    alts: ["front view with dupatta", "hand-embroidered cow motif yoke"] },
  { slug: "ivory-cow-motif-anarkali-set", name: "Ivory Anarkali with Embroidered Cow Motif", cat: "anarkalis", price: 2400, sizes: upTo("XXL"), images: 2,
    colors: ["Ivory"], occasion: "Festive, poojas",
    short: "Pleated ivory Anarkali with a hand-embroidered Pichwai-inspired cow, French-knot trees and mirror work, with pants and dupatta.",
    look: "A serene ivory Anarkali with a hand-embroidered yoke — a red Pichwai-inspired cow among mustard French-knot trees, tiny florals and mirror work. Lace details at the sleeves and hem, with matching pants and a dupatta sprinkled with embroidered motifs.",
    set: "Anarkali, pants and dupatta",
    alts: ["front view with dupatta", "hand-embroidered cow motif yoke"] },
  { slug: "pink-blue-floral-print-suit-set", name: "Pink & Blue Floral Print Suit Set", cat: "suit-sets", price: 3150, sizes: upTo("XXL"), images: 1,
    colors: ["Pink", "Blue"], occasion: "Daywear, festive",
    short: "Blue-and-pink floral print kurta with an embellished V-neck, chevron-print pants and a pink printed dupatta.",
    look: "A vibrant kurta printed with pink florals on blue, with an embellished V-neckline and a printed hem border. Paired with pink chevron-print pants and a pink dupatta with a gold-toned border.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with pink dupatta and chevron pants"] },
  { slug: "purple-pearl-yoke-tassel-suit-set", name: "Purple Pearl-Yoke Suit Set with Tassels", cat: "suit-sets", price: 3100, sizes: upTo("L"), images: 2, featured: true,
    colors: ["Purple", "Gold"], occasion: "Festive, weddings",
    short: "Deep purple kurta with a pearl, stone and zardozi yoke, tie-up tassels, pants and a gold-striped dupatta.",
    look: "A regal purple kurta with a sweeping yoke of pearls, stones and zardozi florals, a tie-up neckline finished with gold tassels, and matching work at the cuffs and hem. Paired with pants and a purple dupatta with broad gold stripes and a pearl edge.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with striped dupatta", "pearl and zardozi yoke with tassels"] },
  { slug: "blue-elephant-print-suit-set", name: "Blue Elephant Print Suit Set", cat: "suit-sets", price: 1600, sizes: upTo("XXXL"), images: 1,
    colors: ["Blue", "Red"], occasion: "Daywear, office",
    short: "Tie-dye blue kurta printed with red elephants and trees, a printed V-neck border, pants and a floral-jaal dupatta.",
    look: "A playful everyday set — a tie-dye blue kurta printed with red elephants and trees of life, a printed V-neck border and shell details. Comes with pants and a blue dupatta printed with a red floral jaal.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with printed dupatta"] },
  { slug: "purple-zari-stripe-suit-gota-dupatta", name: "Purple Zari-Stripe Suit with Gota Dupatta", cat: "suit-sets", price: 3100, sizes: upTo("XXL"), images: 2,
    colors: ["Purple", "Silver"], occasion: "Festive, weddings",
    short: "Purple V-neck kurta in silver and gold zari stripes with pants and a purple dupatta with gota roundels and a scalloped border.",
    look: "A striking purple V-neck kurta woven with silver and gold zari stripes. The sheer purple dupatta is finished with gota-patti roundels and a scalloped gota border.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with gota dupatta", "zari stripes and gota roundel dupatta"] },
  { slug: "sky-blue-rose-embroidered-suit-set", name: "Sky Blue Rose-Embroidered Suit Set", cat: "suit-sets", price: 1950, sizes: upTo("XXL"), images: 2,
    colors: ["Sky blue", "Coral"], occasion: "Daywear, festive",
    short: "Sky-blue A-line kurta with a mandarin collar, coral rose and vine embroidery, a shell tassel, pants and dupatta.",
    look: "A breezy sky-blue A-line kurta with a mandarin collar, coral roses and golden vines embroidered down the placket, embroidered buttons and a shell-and-tassel tie. Paired with matching pants and a soft dupatta with embroidered buttis.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with dupatta", "rose and vine embroidery with shell tassel"] },
  { slug: "grey-peplum-printed-sharara-set", name: "Grey Peplum Kurta & Printed Sharara Set", cat: "suit-sets", price: 3400, sizes: upTo("XXL"), images: 2,
    colors: ["Grey", "Pink"], occasion: "Festive, mehendi",
    short: "Grey peplum kurta with French-knot and sequin florals, a printed floral sharara and a pink-bordered dupatta.",
    look: "A pleated grey peplum kurta with a yoke of French-knot, bead and sequin florals and a mirror-and-lace hem. Paired with a floral printed sharara and a grey dupatta with a bold pink border.",
    set: "Peplum kurta, sharara and dupatta",
    alts: ["front view with sharara and dupatta", "French-knot and sequin floral yoke"] },
  { slug: "dusty-rose-mirror-work-anarkali-set", name: "Dusty Rose Mirror-Work Anarkali Set", cat: "anarkalis", price: 3300, sizes: upTo("XXL"), images: 3, featured: true,
    colors: ["Dusty rose"], occasion: "Festive, sangeet",
    short: "Flared dusty-rose Anarkali with a mirror-work yoke, beaded panels and a gota-edged dupatta with tassels.",
    look: "A flared dusty-rose Anarkali with a V-yoke of round mirrors, pearls and beadwork, and slim beaded panels that end in mirror medallions at the hem. Paired with matching pants and a dupatta with a gota edge and tassels.",
    set: "Anarkali, pants and dupatta",
    alts: ["front view with dupatta", "mirror-work and beaded yoke", "beaded panels with mirror medallions"] },
  { slug: "champagne-stone-vine-suit-set", name: "Champagne Stone-Vine Suit Set", cat: "suit-sets", price: 2900, sizes: upTo("XXL"), images: 2,
    colors: ["Champagne", "Gold"], occasion: "Festive, parties",
    short: "Champagne kurta with a stone-studded floral vine and a mirror placket, pants and a sheer gold dupatta.",
    look: "An elegant champagne kurta with a softly glowing finish, traced with a stone-studded floral vine and a lattice-and-mirror placket. Paired with matching pants and a sheer gold dupatta with a scalloped edge.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with sheer dupatta", "stone floral vine and mirror placket"] },
  { slug: "green-blue-gota-yoke-anarkali-set", name: "Bottle Green Anarkali with Blue Gota Yoke", cat: "anarkalis", price: 3200, sizes: upTo("XXL"), images: 3,
    colors: ["Bottle green", "Teal blue"], occasion: "Festive, poojas",
    short: "Bottle-green Anarkali with a teal-blue gota-lattice yoke and zardozi leaf motif, pants and a two-tone dupatta.",
    look: "A flowing bottle-green Anarkali with a contrasting teal-blue yoke in a gota lattice, centred on a zardozi leaf motif and edged with coin sequins. Paired with green pants and a blue-and-green dupatta with a gota border.",
    set: "Anarkali, pants and dupatta",
    alts: ["front view with two-tone dupatta", "gota lattice yoke with zardozi leaf", "flowing Anarkali and dupatta border"] },
  { slug: "coral-ikat-print-suit-set", name: "Coral Ikat-Print Suit Set", cat: "suit-sets", price: 1950, sizes: upTo("XXXL"), images: 3,
    colors: ["Coral", "Maroon"], occasion: "Daywear, office",
    short: "Coral ikat-print kurta with an embroidered printed yoke and mirror work, coral pants and a printed dupatta.",
    look: "A bright coral kurta in an ikat-style print, with a printed yoke embellished with mirrors, sequins and thread knots, and a printed hem border. Comes with coral pants and a matching printed dupatta with striped ends.",
    set: "Kurta, pants and dupatta",
    alts: ["front view with printed dupatta", "embroidered printed yoke with mirrors", "printed hem border, dupatta and pants"] },
  { slug: "gold-brocade-border-anarkali-set", name: "Gold Anarkali with Brocade Border", cat: "anarkalis", price: 3250, sizes: upTo("XXL"), images: 3, featured: true,
    colors: ["Gold", "Rust orange"], occasion: "Weddings, festive",
    short: "Shimmering gold Anarkali with an orange zardozi-and-gota yoke, rust brocade hem border and a matching brocade-edged dupatta.",
    look: "A shimmering gold Anarkali with a statement yoke of gota flowers and zardozi on a rust-orange base, finished with a wide rust brocade border at the hem. The matching gold dupatta is edged in the same brocade.",
    set: "Anarkali, pants and dupatta",
    alts: ["front view with brocade-edged dupatta", "gota and zardozi floral yoke", "rust brocade hem border"] },
];

const clip = (t: string, n: number) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n - 1)).replace(/[,·—\s]+$/, "") + "…");

function seo(it: Item) {
  const kind = it.cat === "anarkalis" ? "Anarkali" : "Suit Set";
  // the site adds " | Stay Tuned Boutique" to every title
  const withKind = `${it.name} — ${kind}`;
  const title = it.name.toLowerCase().includes(kind.toLowerCase().split(" ")[0]) || withKind.length > 48 ? it.name : withKind;
  return {
    title: clip(title, 48),
    description: clip(`₹${it.price.toLocaleString("en-IN")} · Sizes ${range(it.sizes)} · Custom add-ons. ${it.short}`, 158),
  };
}

async function main() {
  const cats = await db.query.categories.findMany({ where: inArray(schema.categories.slug, ["suit-sets", "anarkalis"]) });
  const catId = (slug: string) => { const c = cats.find((x) => x.slug === slug); if (!c) throw new Error(`Missing category ${slug} — run npm run setup first`); return c.id; };
  // make sure both collections are visible
  await db.update(schema.categories).set({ isActive: true }).where(inArray(schema.categories.slug, ["suit-sets", "anarkalis"]));

  let added = 0;
  for (const it of I) {
    const s = seo(it);
    const [row] = await db.insert(schema.products).values({
      name: it.name, slug: it.slug, sku: `STB-${it.slug.split("-").map((w) => w[0]).join("").toUpperCase()}-${it.price}`, categoryId: catId(it.cat),
      price: it.price * 100, compareAtPrice: null, stock: 0, madeToOrder: false, leadTimeDays: null,
      sizes: it.sizes, soldOutSizes: [], colors: it.colors, fabric: it.fabric ?? null, occasion: it.occasion,
      shortDescription: it.short,
      description: `${it.look}\n\nChoose your size from ${range(it.sizes)}, add a feeding zip, padding or cancan, or tell us what you’d like changed in the customisation box. Not sure about the fit? Talk to our designer on WhatsApp before you order.`,
      details: [`Set: ${it.set}`, ...(it.fabric ? [`Fabric: ${it.fabric}`] : []), `Colour: ${it.colors.join(", ")}`, `Sizes: ${range(it.sizes)}`, `Occasion: ${it.occasion}`, "Add-ons: feeding zip, padding, cancan", "Customisation: available — or share your measurements"].join("\n"),
      customOptions: [DRESS_ADDONS], allowCustomMeasurements: true, allowNote: true,
      isFeatured: !!it.featured, isNewArrival: true, status: "active", seoTitle: s.title, seoDescription: s.description,
    }).onConflictDoNothing({ target: schema.products.slug }).returning({ id: schema.products.id });
    if (!row) { console.log(`= exists  ${it.name} (left unchanged)`); continue; }
    await db.insert(schema.productImages).values(Array.from({ length: it.images }, (_, i) => ({
      productId: row.id, url: `/products/${it.slug}-${i + 1}.jpg`, alt: `${it.name} — ${it.alts[i] ?? "detail"}`, sortOrder: i,
    })));
    added++;
    console.log(`✓ ${it.name} — ₹${it.price.toLocaleString("en-IN")} (${range(it.sizes)})`);
  }

  // fresh cover images for the two collections (only if they still use the older placeholder covers)
  await db.update(schema.categories).set({ imageUrl: "/products/peach-sequin-suit-painted-dupatta-1.jpg" })
    .where(and(eq(schema.categories.slug, "suit-sets"), eq(schema.categories.imageUrl, "/products/cream-floral-silk-suit-lavender-dupatta-1.jpg")));
  await db.update(schema.categories).set({ imageUrl: "/products/gold-brocade-border-anarkali-set-1.jpg" })
    .where(and(eq(schema.categories.slug, "anarkalis"), eq(schema.categories.imageUrl, "/products/maroon-silk-anarkali-set-1.jpg")));

  console.log(`\nDone — ${added} new product${added === 1 ? "" : "s"} added. They appear on the live site within ~5 minutes.`);
}

main().then(() => pool.end()).catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
