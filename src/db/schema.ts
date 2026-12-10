import {
  pgTable, uuid, text, integer, boolean, timestamp, jsonb, serial, index, uniqueIndex, date,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
};

/* ----------------------------------------------------------------- types */
export type CustomOptionGroup = {
  name: string;               // e.g. "Sleeve length"
  required: boolean;
  hint?: string;              // helper text shown under the option, e.g. "Ready in 15 extra days"
  /** chips = clickable buttons (default) · select = dropdown · text = typed answer ·
   *  checkboxes = tick any number (add-ons; stored as "A, B").
   *  A "select" with no choices yet renders as a text box until the admin adds values. */
  type?: "chips" | "select" | "text" | "checkboxes";
  /** Only show (and require/charge) this group when another group has a given choice selected. */
  showIf?: { group: string; choice: string };
  placeholder?: string;
  choices: { label: string; priceDelta: number }[]; // priceDelta in paise
};

/** A size chart table: column headings (first is usually "Size") and rows of values. */
export type SizeChartTable = { columns: string[]; rows: string[][]; note?: string };

export type Measurements = Partial<Record<
  "bust" | "waist" | "hip" | "height" | "shoulder" | "armhole" | "sleeveLength" | "topLength" | "bottomLength" | "neckFront" | "neckBack" | "notes",
  string
>>;
export type Address = {
  line1: string; line2?: string; city: string; state: string; pincode: string; country: string;
};

/* ----------------------------------------------------------------- admin */
export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["owner", "staff"] }).notNull().default("staff"),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("admin_users_email_idx").on(t.email)]);

/* ----------------------------------------------------------------- catalogue */
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  ...timestamps,
}, (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  sku: text("sku"),
  shortDescription: text("short_description"),
  description: text("description"),
  details: text("details"),                      // fabric, care, fit — one per line
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  price: integer("price").notNull(),             // paise
  compareAtPrice: integer("compare_at_price"),   // paise
  stock: integer("stock").notNull().default(0),          // internal only — never shown to customers
  isSoldOut: boolean("is_sold_out").notNull().default(false),   // set manually by admin
  soldOutSizes: jsonb("sold_out_sizes").$type<string[]>().notNull().default([]),
  madeToOrder: boolean("made_to_order").notNull().default(false),
  leadTimeDays: integer("lead_time_days"),
  sizes: jsonb("sizes").$type<string[]>().notNull().default([]),
  colors: jsonb("colors").$type<string[]>().notNull().default([]),
  sizeChart: jsonb("size_chart").$type<SizeChartTable>(),       // per-product chart; falls back to the site default
  fabric: text("fabric"),
  occasion: text("occasion"),
  customOptions: jsonb("custom_options").$type<CustomOptionGroup[]>().notNull().default([]),
  allowCustomMeasurements: boolean("allow_custom_measurements").notNull().default(true),
  allowNote: boolean("allow_note").notNull().default(true),   // show the "Customisation box"
  isFeatured: boolean("is_featured").notNull().default(false),
  isNewArrival: boolean("is_new_arrival").notNull().default(true),
  status: text("status", { enum: ["draft", "active", "archived"] }).notNull().default("draft"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  ...timestamps,
}, (t) => [
  uniqueIndex("products_slug_idx").on(t.slug),
  index("products_category_idx").on(t.categoryId),
  index("products_status_idx").on(t.status),
]);

export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("product_images_product_idx").on(t.productId)]);

/* ----------------------------------------------------------------- customers */
export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),                // normalised 10-digit Indian mobile
  email: text("email"),
  city: text("city"),
  state: text("state"),
  lastAddress: jsonb("last_address").$type<Address>(),
  measurements: jsonb("measurements").$type<Measurements>(),
  notes: text("notes"),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  ...timestamps,
}, (t) => [uniqueIndex("customers_phone_idx").on(t.phone), index("customers_email_idx").on(t.email)]);

/* ----------------------------------------------------------------- orders */
export const ORDER_STATUSES = ["pending", "confirmed", "in_stitching", "ready", "shipped", "delivered", "cancelled", "refunded"] as const;
export const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"] as const;

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: serial("number").notNull(),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  shippingAddress: jsonb("shipping_address").$type<Address>().notNull(),
  subtotal: integer("subtotal").notNull(),
  shipping: integer("shipping").notNull().default(0),
  discount: integer("discount").notNull().default(0),
  total: integer("total").notNull(),
  status: text("status", { enum: ORDER_STATUSES }).notNull().default("pending"),
  paymentStatus: text("payment_status", { enum: PAYMENT_STATUSES }).notNull().default("pending"),
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  customerNotes: text("customer_notes"),
  adminNotes: text("admin_notes"),
  trackingNumber: text("tracking_number"),
  courier: text("courier"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [
  uniqueIndex("orders_number_idx").on(t.number),
  uniqueIndex("orders_rzp_order_idx").on(t.razorpayOrderId),
  index("orders_customer_idx").on(t.customerId),
  index("orders_status_idx").on(t.status),
  index("orders_created_idx").on(t.createdAt),
]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  imageUrl: text("image_url"),
  size: text("size"),
  options: jsonb("options").$type<Record<string, string>>().notNull().default({}),
  measurements: jsonb("measurements").$type<Measurements>(),
  note: text("note"),                            // customer's "customisation box" text
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: integer("line_total").notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId)]);

/* ----------------------------------------------------------------- enquiries */
export const ENQUIRY_STATUSES = ["new", "in_progress", "quoted", "converted", "closed"] as const;

export const enquiries = pgTable("enquiries", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type", { enum: ["general", "custom_order", "product"] }).notNull().default("general"),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  subject: text("subject"),
  message: text("message").notNull(),
  garmentType: text("garment_type"),
  occasion: text("occasion"),
  budget: text("budget"),
  requiredBy: date("required_by"),
  measurements: jsonb("measurements").$type<Measurements>(),
  referenceImages: jsonb("reference_images").$type<string[]>().notNull().default([]),
  status: text("status", { enum: ENQUIRY_STATUSES }).notNull().default("new"),
  adminNotes: text("admin_notes"),
  ...timestamps,
}, (t) => [index("enquiries_status_idx").on(t.status), index("enquiries_created_idx").on(t.createdAt)]);

/* ----------------------------------------------------------------- reviews */
export const REVIEW_STATUSES = ["pending", "approved", "hidden"] as const;
export const REVIEW_SOURCES = ["website", "whatsapp", "instagram", "google", "in_store"] as const;

/** Customer reviews. Website submissions start as pending and appear only after the boutique approves them. */
export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  city: text("city"),
  phone: text("phone"),
  rating: integer("rating").notNull(),
  title: text("title"),
  body: text("body").notNull(),
  source: text("source", { enum: REVIEW_SOURCES }).notNull().default("website"),
  /** True when the phone number matches a paid order. */
  verified: boolean("verified").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  status: text("status", { enum: REVIEW_STATUSES }).notNull().default("pending"),
  reply: text("reply"),
  ...timestamps,
}, (t) => [index("reviews_status_idx").on(t.status), index("reviews_product_idx").on(t.productId)]);

/* ----------------------------------------------------------------- content */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
});

/* ----------------------------------------------------------------- relations */
export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  images: many(productImages),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const customersRelations = relations(customers, ({ many }) => ({ orders: many(orders), enquiries: many(enquiries) }));
export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));
export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
}));

export const enquiriesRelations = relations(enquiries, ({ one }) => ({
  customer: one(customers, { fields: [enquiries.customerId], references: [customers.id] }),
  product: one(products, { fields: [enquiries.productId], references: [products.id] }),
}));

export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type Review = typeof reviews.$inferSelect;
