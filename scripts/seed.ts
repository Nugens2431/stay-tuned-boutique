/**
 * Seeds the owner admin account, categories, site settings and (optionally) demo products.
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
 *   SEED_DEMO=true adds 8 demo products (placeholder artwork) — off by default.
 * Idempotent: re-running never duplicates rows or overwrites edited content.
 */
import "./load-env.mjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, sql } from "drizzle-orm";
import pg from "pg";
import bcrypt from "bcryptjs";
import * as schema from "../src/db/schema";

const url = process.env.DATABASE_URL!;
const pool = new pg.Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });
const db = drizzle(pool, { schema });
const R = (rupees: number) => rupees * 100;

const CATEGORIES = [
  { name: "Kurtis", slug: "kurtis", description: "Everyday elegance to festive statement kurtis, in standard sizes or tailored to you.", sortOrder: 1, imageUrl: "/placeholders/p2.jpg" },
  { name: "Anarkalis", slug: "anarkalis", description: "Flowing, floor-sweeping Anarkalis for celebrations and special occasions.", sortOrder: 2, imageUrl: "/placeholders/p1.jpg" },
  { name: "Embroidered Dresses", slug: "embroidered-dresses", description: "Hand-finished embroidery on graceful silhouettes.", sortOrder: 3, imageUrl: "/placeholders/p6.jpg" },
  { name: "Traditional Outfits", slug: "traditional-outfits", description: "Complete traditional ensembles — sets, shararas and more.", sortOrder: 4, imageUrl: "/placeholders/p4.jpg" },
  { name: "Custom Wear", slug: "custom-wear", description: "Made-to-measure pieces designed around you.", sortOrder: 5, imageUrl: "/placeholders/p7.jpg" },
];

const sleeve = { name: "Sleeve length", required: false, choices: [{ label: "Three-quarter", priceDelta: 0 }, { label: "Full sleeve", priceDelta: R(150) }, { label: "Sleeveless", priceDelta: 0 }] };
const lining = { name: "Lining", required: false, choices: [{ label: "No lining", priceDelta: 0 }, { label: "Cotton lining", priceDelta: R(250) }] };
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const DEMO = [
  { name: "Ivory Chikankari Straight Kurti", cat: "kurtis", price: 1899, compare: 2299, fabric: "Cotton", occasion: "Daily wear", img: [3, 8], featured: true },
  { name: "Teal Mirror-Work A-Line Kurti", cat: "kurtis", price: 2199, fabric: "Rayon", occasion: "Festive", img: [2, 5], featured: true },
  { name: "Aqua Floor-Length Anarkali", cat: "anarkalis", price: 4999, compare: 5999, fabric: "Georgette", occasion: "Wedding", img: [1, 7], featured: true, mto: true },
  { name: "Deep Teal Zari Anarkali Set", cat: "anarkalis", price: 6499, fabric: "Silk blend", occasion: "Festive", img: [7, 4], mto: true },
  { name: "Champagne Thread-Work Dress", cat: "embroidered-dresses", price: 3799, fabric: "Chanderi", occasion: "Party", img: [6, 3], featured: true },
  { name: "Seafoam Hand-Embroidered Maxi", cat: "embroidered-dresses", price: 4299, fabric: "Cotton silk", occasion: "Festive", img: [5, 8] },
  { name: "Petrol Blue Sharara Set", cat: "traditional-outfits", price: 5499, compare: 6299, fabric: "Georgette", occasion: "Wedding", img: [4, 1], mto: true },
  { name: "Mist Blue Palazzo Set", cat: "traditional-outfits", price: 3299, fabric: "Cotton", occasion: "Daily wear", img: [8, 2] },
];

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase(), password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    const exists = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.email, email) });
    if (!exists) {
      await db.insert(schema.adminUsers).values({ name: process.env.ADMIN_NAME ?? "Owner", email, passwordHash: await bcrypt.hash(password, 12), role: "owner" });
      console.log(`✓ owner admin created: ${email}`);
    } else console.log("• admin already exists");
  } else console.log("• ADMIN_EMAIL / ADMIN_PASSWORD not set — skipped admin");

  await db.insert(schema.categories).values(CATEGORIES).onConflictDoNothing();
  console.log("✓ categories");

  await db.insert(schema.siteSettings).values({ key: "site", value: {} }).onConflictDoNothing();

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.products);
  if (process.env.SEED_DEMO === "true" && count === 0) {
    const cats = await db.query.categories.findMany();
    const catId = (slug: string) => cats.find((c) => c.slug === slug)!.id;
    for (const d of DEMO) {
      const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const [prod] = await db.insert(schema.products).values({
        name: d.name, slug, sku: `STB-${slug.slice(0, 10).toUpperCase()}`,
        shortDescription: `${d.fabric} ${d.cat === "anarkalis" ? "Anarkali" : "piece"} finished by hand — available in standard sizes or custom-stitched.`,
        description: `A graceful ${d.fabric.toLowerCase()} design from our ${d.occasion.toLowerCase()} edit.\n\nEvery piece is finished in our studio. Choose a standard size, or select “Custom” and share your measurements for a personalised fit.\n\n(Demo product — replace with real photos and details from the admin panel.)`,
        details: `Fabric: ${d.fabric}\nOccasion: ${d.occasion}\nCare: Gentle hand wash or dry clean\nDispatch: ${d.mto ? "10–14 days (made to order)" : "2–4 days"}`,
        categoryId: catId(d.cat), price: R(d.price), compareAtPrice: d.compare ? R(d.compare) : null,
        stock: d.mto ? 0 : 12, madeToOrder: !!d.mto, leadTimeDays: d.mto ? 14 : null,
        sizes: SIZES, colors: [], fabric: d.fabric, occasion: d.occasion,
        customOptions: d.cat === "kurtis" || d.cat === "anarkalis" ? [sleeve, lining] : [lining],
        isFeatured: !!d.featured, isNewArrival: true, status: "active",
      }).returning();
      await db.insert(schema.productImages).values(d.img.map((n, i) => ({ productId: prod.id, url: `/placeholders/p${n}.jpg`, alt: d.name, sortOrder: i })));
    }
    console.log(`✓ ${DEMO.length} demo products`);
  }
}

main().then(() => pool.end()).catch(async (e) => { console.error(e); await pool.end(); process.exit(1); });
