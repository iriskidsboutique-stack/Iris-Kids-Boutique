import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const heroSlidesTable = pgTable("hero_slides", {
  id: serial("id").primaryKey(),
  image: text("image").notNull(),
  title: text("title").notNull(),
  titleHe: text("title_he"),
  subtitle: text("subtitle"),
  subtitleHe: text("subtitle_he"),
  promoText: text("promo_text"),
  promoTextHe: text("promo_text_he"),
  promoColor: text("promo_color"),
  ctaText: text("cta_text"),
  ctaTextHe: text("cta_text_he"),
  category: text("category"),
  textAlign: text("text_align").notNull().default("right"),
  titleSize: text("title_size").notNull().default("md"),
  titleFont: text("title_font").notNull().default("default"),
  textRows: text("text_rows"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const categoriesTable = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  nameEn: text("name_en"),
  nameHe: text("name_he"),
  image: text("image"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DbHeroSlide = typeof heroSlidesTable.$inferSelect;
export type DbCategory = typeof categoriesTable.$inferSelect;
