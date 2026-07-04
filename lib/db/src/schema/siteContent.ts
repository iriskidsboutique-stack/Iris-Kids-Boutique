import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const heroSlidesTable = pgTable("hero_slides", {
  id: serial("id").primaryKey(),
  image: text("image").notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  promoText: text("promo_text"),
  promoColor: text("promo_color"),
  ctaText: text("cta_text"),
  category: text("category"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const categoriesTable = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  nameEn: text("name_en"),
  image: text("image"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DbHeroSlide = typeof heroSlidesTable.$inferSelect;
export type DbCategory = typeof categoriesTable.$inferSelect;
