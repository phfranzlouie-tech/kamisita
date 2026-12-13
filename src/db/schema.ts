import { pgTable, serial, text, integer, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";

export const shirtTypes = pgTable("shirt_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  shape: text("shape").notNull().default("crew"), // crew | vneck | longsleeve
  basePrice: integer("base_price").notNull(), // PHP, whole pesos
  imageUrl: text("image_url"), // optional product photo
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const shirtColors = pgTable("shirt_colors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  hex: text("hex").notNull(),
  priceAdjust: integer("price_adjust").notNull().default(0),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const shirtSizes = pgTable("shirt_sizes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  priceAdjust: integer("price_adjust").notNull().default(0),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const shirtMaterials = pgTable("shirt_materials", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  priceAdjust: integer("price_adjust").notNull().default(0),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const designs = pgTable("designs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url").notNull(),
  price: integer("price").notNull().default(0),
  collection: text("collection").notNull().default("Bohol Classics"),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  fee: integer("fee").notNull(),
  active: boolean("active").notNull().default(true),
});

// Every file a customer (or AI) produces. Orders may only reference assets in this table.
export const assets = pgTable("assets", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(), // ai | upload | receipt
  url: text("url").notNull(),
  prompt: text("prompt"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("assets_kind_ip_idx").on(t.kind, t.ipHash, t.createdAt)]);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export type Placement = { area: "front" | "back" | "left_sleeve" | "right_sleeve"; cx: number; cy: number; w: number };

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  ref: text("ref").notNull().unique(),
  accessToken: text("access_token").notNull(),
  status: text("status").notNull().default("pending_payment"),
  paymentStatus: text("payment_status").notNull().default("unpaid"), // unpaid | submitted | verified | rejected
  fullName: text("full_name").notNull(),
  contact: text("contact").notNull(),
  province: text("province").notNull().default("Bohol"),
  municipality: text("municipality").notNull(),
  barangay: text("barangay").notNull(),
  address: text("address").notNull(),
  subtotal: integer("subtotal").notNull(),
  shippingFee: integer("shipping_fee").notNull(),
  total: integer("total").notNull(),
  receiptAssetId: integer("receipt_asset_id").references(() => assets.id),
  paymentReference: text("payment_reference"),
  customerNote: text("customer_note"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  source: text("source").notNull(), // catalog | ai | upload
  designId: integer("design_id").references(() => designs.id),
  designAssetId: integer("design_asset_id").references(() => assets.id),
  designUrl: text("design_url").notNull(),
  designTitle: text("design_title").notNull(),
  shirtTypeName: text("shirt_type_name").notNull(),
  shape: text("shape").notNull(),
  colorName: text("color_name").notNull(),
  colorHex: text("color_hex").notNull(),
  sizeName: text("size_name").notNull(),
  materialName: text("material_name"),
  placements: jsonb("placements").$type<Placement[]>().notNull(),
  instructions: text("instructions"),
  handcrafted: boolean("handcrafted").notNull().default(false),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(),
  breakdown: jsonb("breakdown").$type<{ label: string; amount: number }[]>().notNull(),
});

export const orderEvents = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  message: text("message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
