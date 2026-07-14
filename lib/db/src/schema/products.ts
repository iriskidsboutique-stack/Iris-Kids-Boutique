import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameHe: text("name_he"),
  category: text("category").notNull(),
  price: integer("price").notNull(),
  tag: text("tag"),
  description: text("description"),
  sizes: text("sizes").array().notNull().default([]),
  soldOutSizes: text("sold_out_sizes").array().notNull().default([]),
  images: text("images").array().notNull().default([]),
  discountPercent: integer("discount_percent"),
  discountColor: text("discount_color"),
  imagePosition: text("image_position"),
  imageZoom: real("image_zoom"),
  cardImage: text("card_image"),
  colors: text("colors"),
  types: text("types"),
  sku: text("sku").unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type DbProduct = typeof productsTable.$inferSelect;
