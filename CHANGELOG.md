# Changelog — Stay Tuned Boutique

## v1.3 — 5 Dec 2026: client voice-note requirements (Master Development Prompt)

### Done
| Requirement | What changed |
|---|---|
| **Stock visibility** | "Only X left" removed. Stock is never sent to the browser. Availability is **manual**: *Mark as Sold Out* per product, plus **sold-out sizes**, which appear crossed out. A one-click Available/Sold out switch is in the product list. |
| **Sizes and size chart** | A **Size chart** link sits beside the size buttons and opens a measurement table. Each product can have **its own chart**, with a site-wide default as fallback. Columns and rows are editable in admin. The link stays hidden until measurements are entered. |
| **Customisation section** | A dedicated **"Customise your piece"** section sits **below the description**. **Padding** (Padded / No pad) and **Zip** (Zip required / Zip not required) can be added to any product with one click. Options are product-specific and support follow-up choices. Selections are saved with orders and included in WhatsApp messages. |
| **WhatsApp chat** | A button on every product opens WhatsApp with the product name, selected size, every chosen option, measurements, the customisation note and the product link. It uses the boutique number from Admin → Website content and stays hidden until a number is entered. |
| **Policies** | Separate **Shipping, Refund, Exchange**, Privacy and Terms pages, edited in Admin → Website content → Policies. Empty policies show a "being finalised, please contact us" note. The old `/policies/returns` link redirects to Exchange. |
| **About Us** | Rewritten around handcrafted, premium quality, comfort, customisation and pricing & kits. Fully editable (intro, highlights, pricing text, image). |
| **Promotional banners** | Two homepage banner slots (after collections / before latest arrivals) with image, text, button, style and position, plus an on/off switch. Edited under Website content → Banners. |
| **Maxi Dress focus** | New **Maxi Dresses** collection, first in the menu, used in the hero and banner copy and in the custom-order form. Menus and homepage show **only collections that have products**. |
| **Blouse / Saree conflict** | **Sarees** and **Blouses** categories and both saree products are **unpublished**, following the later recording. Their options (Stitch blouse → size/padding, Wrap on saree → waist/height) stay fully configured, so publishing them is one click. |
| **Social media** | Admin fields for the **new** Instagram and Facebook business pages. They appear in the footer and structured data only once entered. No existing page is linked. |
| **No invented facts** | Removed: the ₹99 shipping fee, the free-shipping threshold of ₹2,999, "Mon–Sat 10–8", "call within 24 hours", "7–14 days", "2–4 days", "Pan-India shipping", the template return windows and refund times, and the generic size-chart measurements. Shipping now defaults to free (₹0) until the client sets a fee. |
| **SEO fixes** | The homepage now uses the admin SEO title and description (it used the default before), with a canonical URL and Open Graph URL. Product and About pages get an `og:url`. Product structured data shows OutOfStock only when the product is marked sold out. The sitemap lists the new policy pages. A hidden product returns `noindex`. |
| **Windows / VS Code** | `npm start` works on Windows (Linux-only `${PORT:-3000}` syntax removed). All database scripts read `.env.local`. One-command `npm run setup`. VS Code recommended extensions and settings. See `INSTALL-VSCODE.md`. |
| **Image uploads** | Runtime uploads in `public/uploads` are now served correctly in production (new `/uploads/*` route, protected against path traversal). `ALLOW_LOCAL_UPLOADS=true` is for servers with a permanent disk. |
| **Import script** | Now **insert-only**: re-running never overwrites admin edits. Demo products are off by default. |

### Database changes (migration `0003_soldout_sizechart`, applied automatically)
- `products.is_sold_out` boolean, default false
- `products.sold_out_sizes` jsonb text array, default `[]`
- `products.size_chart` jsonb, nullable
- Policies, About, banners and the default size chart are stored in the existing `site_settings` row. **No data deleted.**

### Files changed in this version
`.env.example`, `.vscode/*` (new), `INSTALL-VSCODE.md` (new), `README.md`, `CHANGELOG.md` (new), `drizzle.config.ts`, `drizzle/0003_*` (new), `next.config.ts`, `package.json`, `scripts/import-products.ts`, `scripts/load-env.mjs` (new), `scripts/migrate.mjs`, `scripts/seed.ts`, `src/app/(site)/{about,actions,collections,contact,custom-orders,page,policies,product,shop}`, `src/app/admin/(dashboard)/products/*`, `src/app/admin/actions/products.ts`, `src/app/sitemap.ts`, `src/app/uploads/[...path]/route.ts` (new), `src/components/admin/{ContentForm,ProductForm,SizeChartEditor (new)}`, `src/components/site/{EnquiryForm,Footer,Header,HeaderClient,HeroSlider,ProductCard,ProductConfigurator,PromoBanner (new),SizeChart}`, `src/db/schema.ts`, `src/lib/{orders,pricing,settings,storage}.ts`

### Testing done (production build, fresh database, Chrome desktop 1440px + mobile 390px)
- **Fresh install:** `npm run setup` on an empty database: migrations, admin, categories and 21 products all OK. TypeScript and the production build pass.
- **Admin:**
  - login works, and Website content saves (WhatsApp, Instagram, policy text, size chart);
  - a new product saves with an image upload, a sold-out size, its own size chart and the Padding and Zip presets;
  - the Sold Out switch works.
- **Customer:**
  - the sold-out size is disabled; the size chart opens and shows the **product's own** chart;
  - the customisation section sits below the description; Padding, Zip and the note are selectable;
  - the WhatsApp link holds the full prefilled message, and the number is formatted with 91;
  - add to bag and checkout total are correct;
  - after the admin marks it Sold Out, the button changes to "Sold out" and the server rejects the order;
  - no stock wording anywhere on the page, and no `stock` field in the page data.
- **Routes:**
  - all pages 200; unpublished saree product and category 404;
  - `/policies/returns` redirects (308) to `/policies/exchange`;
  - homepage `<title>` and description come from admin;
  - uploaded image is served directly and through the image optimiser; a path-traversal attempt returns 404.
- **Earlier tests still passing:** Razorpay signature verification, idempotent webhook, follow-up options and server-side option pricing.

### Pending from client
1. **WhatsApp number** for chat buttons, plus phone, email and address.
2. **New Instagram and Facebook page URLs.**
3. **Size charts:** exact sizes and measurements, either for each product or one default.
4. **Policy terms:** shipping (charges, delivery times), refund (eligibility, processing time), exchange (conditions, window), cancellations.
5. **Maxi dress products:** photos, prices, sizes, and whether Padding and Zip add to the price.
6. **Prices** for the 4 draft suit sets (Chanderi, Muslin, 2 × Mulcotton).
7. **Decision:** should Sarees and Blouses be published on this site, on a separate page, or not at all?
8. **"Kits":** confirm the About text matches what they mean. It currently reads "unstitched fabric kit".
9. **Silk album:** is ₹1,800 right for every design, including kids wear? Is stitching offered, and at what price?
10. **Waist and height values** for Wrap-on saree, if Sarees are published.
11. **"Lavender Floral Half Saree":** it's a half-saree outfit in Traditional Outfits and is still published. Should it be hidden with the Saree section?

### Notes on interpretation
- **"Select / Paste / Hide"** in the voice notes is read as the **Select Waist / Select Height** dropdowns from the reference screenshot the client shared. They are implemented and only appear after **Wrap on saree** is clicked.
- **The "existing Stay Tuned Boutique page"** (the client's current customised-products presence) is not part of this codebase, so it couldn't be audited here. Share its link or access if it needs corrections.

## v1.4 — Client corrections batch 1 (Dec 2026)
- Header: logo moved to the left on every page; mobile menu opens from the right.
- Scrolling offers strip above the header (Admin → Website content → Homepage → Scrolling offers strip).
- Product cards: “Add to bag” and “Buy now”; pieces needing a size/option open a quick view.
- Product options per client references: sizes XXXS–5XL, Customization box, “Custom add-ons” checkboxes
  (Feeding zip +₹200, Padded +₹200, Cancan +₹999, Double layer cancan +₹1,500), “Talk to a designer” button.
  Sarees: Size dropdown (Unstitched blouse / 32–38 Non padded or Padded) + Add on (Wrap on saree → Waist & Height, Saree falls).
- Contact: +91 93420 91082 (phone & WhatsApp), Near High Court, Y. Othakadai, Madurai – 625107.
- Policies rewritten: delivery 3–5 days within India; no returns, refunds or exchanges. Privacy & Terms completed.
- About: started 2021, officially registered May 2022, journey timeline.
- Footer: full contact column, directions link, all collections, policy links.
- SEO: keywords, local-business structured data (Madurai address, founding year), geo tags.
- New command: `npm run db:content` applies the above content and product options to an existing database.

## v1.5 — Hero, emails, footer (Dec 2026)
- Hero rebuilt as a split layout: copy on the left, full-length model on the right (no chest crop, no text over the photo);
  photo-first on mobile. New slides: orange suit set, lotus half saree, kids set. Prev/next arrows; pauses on hover.
- Emails for every form (needs Resend): contact / custom order / product enquiries → full details, measurements and
  reference photos to the boutique (reply goes to the customer) + confirmation to the customer. Orders → itemised
  confirmation to the customer + full order (options, notes, address, measurements) to the boutique.
  Recipient: ORDER_NOTIFY_EMAIL (comma-separated) or the contact email in Admin.
- Footer: icon badges for phone, WhatsApp, email, hours (none on address); Instagram/Facebook/YouTube icons;
  smaller “Since 2021”.

## v1.6 — Customer reviews (Dec 2026)
- New `reviews` table (migration 0004, applied automatically on deploy).
- /reviews page: average rating, 5→1 star breakdown, all published reviews, write-a-review form.
- Product pages: star rating under the title, reviews section with form, Google rich-result markup
  (aggregateRating + reviews) only when real published reviews exist.
- Homepage “From our clients”: shows real 4–5★ published reviews (featured first), with average rating.
- Website reviews start as Pending; boutique gets an email; “Verified buyer” badge when the phone matches a paid order
  (phone is never shown publicly). Honeypot + rate limit against spam.
- Admin → Reviews: Publish / Hide / Delete, feature on homepage, public replies, and “Add a review you received”
  for genuine WhatsApp / Instagram / Google / in-store reviews (requires confirming the customer’s permission).
- Header: Reviews link; desktop menu now switches to the mobile menu below 1280px so links never wrap.

## v1.7 — December collection + product SEO (Dec 2026)
- 21 new products (`npm run db:collection`, insert-only): 16 suit sets + 5 Anarkalis, prices & size ranges from the
  client's WhatsApp list, 1–3 optimised photos each, sizes XS up to 3XL/5XL as given, custom add-ons + customisation box.
  Fabric only stated where the client confirmed it (kota).
- Product SEO: per-product meta title/description (price + sizes first), descriptive image alt text, OG/Twitter cards
  with price, product:price meta, Merchant-listing schema (shipping 3–5 days India, no-returns policy, seller, colour,
  material, sizes, priceValidUntil), image sitemap.
- Suit Sets / Anarkalis collection covers updated to the new photos.

## v1.7.1 — deploy fix
- Build failed on Railway: live DB had no `reviews` table (v1.6 migration never ran). `prebuild` now runs
  `scripts/migrate.mjs --if-configured`, so every deploy applies pending migrations before building.
- Review queries return empty instead of crashing if the table is ever missing.

## v1.8 — Google & SEO
- Admin → Website content: Search Console + Bing verification codes (SEO tab); Google Maps profile link and
  "ask for reviews" link (Contact & social tab). Saved links must be https; codes are sanitised.
- "Review us on Google" on the Reviews page and footer; "Get directions" opens the Maps profile; Maps profile added
  to store schema (sameAs + hasMap) so Google ties the website to the Maps listing.
- Every product gets a full search description (price · sizes · summary) when none is set; long titles shortened
  to fit Google; truncated imported titles ignored.
- Short collection descriptions padded; empty collections are noindex and left out of the sitemap.
- Homepage share image (Open Graph) added.

## v1.9 — checkout diagnostics, mobile, folded customisation
- Product page: customisation box + add-ons fold under "Customise this piece" (shows +₹ of chosen add-ons);
  opens automatically if a required option is missing. Same in the card quick view.
- Mobile: card actions are bag icon + full-width "Buy now" (no wrapped text); smaller WhatsApp button;
  product review form collapsed by default.
- Checkout errors now carry a reference (RZP-401 = wrong Razorpay keys, RZP-400 = Razorpay rejected the order,
  RZP-NET = Razorpay unreachable, DB-xxxx = database). Full detail in Railway logs under [checkout].
- Admin → Settings → System check: live Razorpay key test (live/test mode + Razorpay's exact message), database
  migration count, and "Refresh website" to clear cached pages (fixes "Product not found" after script imports).

## v1.9.1
- Checkout errors return HTTP 500 (Cloudflare replaced 502 with an HTML page → "Unexpected token '<'").
- Checkout form tolerates non-JSON responses and shows a readable message with ref HTTP-<status>.

## v2.0 — Dec stock list, local currency, overseas checkout, kids ages (24 Dec 2026)
- `npm run db:stock` (insert-only, safe to re-run): 111 new pieces from the client's 18–23 Dec WhatsApp list
  (58 suit sets, 28 kurtis, 25 Anarkalis/gowns), sizes XS up to the size in her caption, her price, 1–3 photos each.
  14 repeats in the chat / pieces already on the site were skipped; 8 existing pieces updated to her latest price/sizes
  (+ her new photos on 6 of them). Purple zari suit is the XS–L one; purple pearl-yoke XS–2XL; red zari XS–3XL.
- Older "unstitched silk material" listings reworded as ready-made (dress materials & sarees unchanged).
- Kids wear sized by age: 1–2 Yrs … 11–12 Yrs (admin product form has a "Kids sizes" row).
- Prices shown in the visitor's currency (country from Cloudflare, else browser time zone; switch in the footer).
  Rates refresh every 12 h. Payment is still charged in INR — checkout shows the exact INR amount.
- Checkout accepts overseas addresses: country, postal code, optional region, phone with country code.

## v2.0.1 — build fix
- Build failed with "max clients reached in session mode (pool_size 15)". DB pool is now 2 per build worker and
  5 for the running site (override with DB_POOL_MAX).
