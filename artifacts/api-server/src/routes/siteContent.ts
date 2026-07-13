import { Router, type IRouter } from "express";
import { asc, eq } from "drizzle-orm";
import { db, heroSlidesTable, categoriesTable, productsTable } from "@workspace/db";
import {
  ListHeroSlidesResponse,
  CreateHeroSlideBody,
  CreateHeroSlideResponse,
  UpdateHeroSlideBody,
  UpdateHeroSlideResponse,
  ListCategoriesResponse,
  CreateCategoryBody,
  CreateCategoryResponse,
  UpdateCategoryBody,
  UpdateCategoryResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/adminAuth";

const router: IRouter = Router();

/* ── hero slides ── */

router.get("/hero-slides", async (_req, res) => {
  const rows = await db
    .select()
    .from(heroSlidesTable)
    .orderBy(asc(heroSlidesTable.sortOrder), asc(heroSlidesTable.id));
  res.json(ListHeroSlidesResponse.parse(rows));
});

router.post("/hero-slides", requireAdmin, async (req, res) => {
  const parsed = CreateHeroSlideBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صالحة" });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .insert(heroSlidesTable)
    .values({
      image: d.image,
      title: d.title,
      titleHe: d.titleHe ?? null,
      subtitle: d.subtitle ?? null,
      subtitleHe: d.subtitleHe ?? null,
      promoText: d.promoText ?? null,
      promoTextHe: d.promoTextHe ?? null,
      promoColor: d.promoColor ?? null,
      ctaText: d.ctaText ?? null,
      ctaTextHe: d.ctaTextHe ?? null,
      category: d.category ?? null,
      textAlign: d.textAlign ?? "right",
      titleSize: d.titleSize ?? "md",
      titleFont: d.titleFont ?? "default",
      textRows: d.textRows ?? null,
      sortOrder: d.sortOrder ?? 0,
    })
    .returning();
  res.status(201).json(CreateHeroSlideResponse.parse(row));
});

router.post("/hero-slides/reorder", requireAdmin, async (req, res) => {
  const { ids } = req.body as { ids?: unknown };
  if (!Array.isArray(ids) || ids.some(x => !Number.isInteger(x))) {
    res.status(400).json({ error: "ids must be an array of integers" });
    return;
  }
  await db.transaction(async (tx) => {
    for (let i = 0; i < ids.length; i++) {
      await tx
        .update(heroSlidesTable)
        .set({ sortOrder: i })
        .where(eq(heroSlidesTable.id, ids[i] as number));
    }
  });
  res.json({ message: "ok" });
});

router.put("/hero-slides/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params["id"]);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const parsed = UpdateHeroSlideBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صالحة" });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .update(heroSlidesTable)
    .set({
      image: d.image,
      title: d.title,
      titleHe: d.titleHe ?? null,
      subtitle: d.subtitle ?? null,
      subtitleHe: d.subtitleHe ?? null,
      promoText: d.promoText ?? null,
      promoTextHe: d.promoTextHe ?? null,
      promoColor: d.promoColor ?? null,
      ctaText: d.ctaText ?? null,
      ctaTextHe: d.ctaTextHe ?? null,
      category: d.category ?? null,
      textAlign: d.textAlign ?? "right",
      titleSize: d.titleSize ?? "md",
      titleFont: d.titleFont ?? "default",
      textRows: d.textRows ?? null,
      sortOrder: d.sortOrder ?? 0,
    })
    .where(eq(heroSlidesTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "الشريحة غير موجودة" });
    return;
  }
  res.json(UpdateHeroSlideResponse.parse(row));
});

router.delete("/hero-slides/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params["id"]);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const deleted = await db
    .delete(heroSlidesTable)
    .where(eq(heroSlidesTable.id, id))
    .returning({ id: heroSlidesTable.id });
  if (deleted.length === 0) {
    res.status(404).json({ error: "الشريحة غير موجودة" });
    return;
  }
  res.status(204).end();
});

/* ── categories ── */

router.get("/categories", async (_req, res) => {
  const rows = await db
    .select()
    .from(categoriesTable)
    .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.id));
  res.json(ListCategoriesResponse.parse(rows));
});

router.post("/categories", requireAdmin, async (req, res) => {
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صالحة" });
    return;
  }
  const d = parsed.data;
  const name = d.name.trim();
  if (!name) {
    res.status(400).json({ error: "اسم القسم مطلوب" });
    return;
  }
  const [existing] = await db
    .select({ id: categoriesTable.id })
    .from(categoriesTable)
    .where(eq(categoriesTable.name, name));
  if (existing) {
    res.status(400).json({ error: "يوجد قسم بهذا الاسم مسبقاً" });
    return;
  }
  const [row] = await db
    .insert(categoriesTable)
    .values({
      name,
      nameEn: d.nameEn ?? null,
      nameHe: d.nameHe ?? null,
      image: d.image ?? null,
      sortOrder: d.sortOrder ?? 0,
    })
    .returning();
  res.status(201).json(CreateCategoryResponse.parse(row));
});

router.put("/categories/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params["id"]);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const parsed = UpdateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صالحة" });
    return;
  }
  const d = parsed.data;
  const name = d.name.trim();
  if (!name) {
    res.status(400).json({ error: "اسم القسم مطلوب" });
    return;
  }
  const [current] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, id));
  if (!current) {
    res.status(404).json({ error: "القسم غير موجود" });
    return;
  }
  if (name !== current.name) {
    const [dup] = await db
      .select({ id: categoriesTable.id })
      .from(categoriesTable)
      .where(eq(categoriesTable.name, name));
    if (dup) {
      res.status(400).json({ error: "يوجد قسم بهذا الاسم مسبقاً" });
      return;
    }
  }
  const row = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(categoriesTable)
      .set({
        name,
        nameEn: d.nameEn ?? null,
        nameHe: d.nameHe ?? null,
        image: d.image ?? null,
        sortOrder: d.sortOrder ?? current.sortOrder,
      })
      .where(eq(categoriesTable.id, id))
      .returning();
    if (updated && name !== current.name) {
      await tx
        .update(productsTable)
        .set({ category: name })
        .where(eq(productsTable.category, current.name));
    }
    return updated;
  });
  res.json(UpdateCategoryResponse.parse(row));
});

router.delete("/categories/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params["id"]);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const [current] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, id));
  if (!current) {
    res.status(404).json({ error: "القسم غير موجود" });
    return;
  }
  const inUse = await db
    .select({ id: productsTable.id })
    .from(productsTable)
    .where(eq(productsTable.category, current.name))
    .limit(1);
  if (inUse.length > 0) {
    res.status(400).json({ error: "لا يمكن حذف القسم — توجد منتجات مرتبطة به" });
    return;
  }
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.status(204).end();
});

export default router;
