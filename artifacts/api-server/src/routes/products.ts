import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  CreateProductBody,
  CreateProductResponse,
  ListProductsResponse,
  UpdateProductBody,
  UpdateProductResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/adminAuth";

const router: IRouter = Router();

router.get("/products", async (_req, res) => {
  const rows = await db
    .select()
    .from(productsTable)
    .orderBy(productsTable.createdAt);
  const data = ListProductsResponse.parse(rows);
  res.json(data);
});

router.post("/products", requireAdmin, async (req, res) => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات المنتج غير صالحة" });
    return;
  }
  const { name, nameHe, category, price, tag, description, sizes, soldOutSizes, images, discountPercent, discountColor, imagePosition, imageZoom, cardImage } = parsed.data;
  const [row] = await db
    .insert(productsTable)
    .values({
      name,
      nameHe: nameHe ?? null,
      category,
      price,
      tag: tag ?? null,
      description: description ?? null,
      sizes,
      soldOutSizes: soldOutSizes ?? [],
      images,
      discountPercent: discountPercent ?? null,
      discountColor: discountPercent ? (discountColor ?? null) : null,
      imagePosition: imagePosition ?? null,
      imageZoom: imageZoom ?? null,
      cardImage: cardImage ?? null,
    })
    .returning();
  const data = CreateProductResponse.parse(row);
  res.status(201).json(data);
});

router.patch("/products/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params["id"]);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات غير صالحة" });
    return;
  }
  const [existing] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }

  const updates: Partial<typeof existing> = {};

  if (parsed.data.name !== undefined)        updates.name        = parsed.data.name;
  if (parsed.data.nameHe !== undefined)      updates.nameHe      = parsed.data.nameHe;
  if (parsed.data.category !== undefined)    updates.category    = parsed.data.category;
  if (parsed.data.price !== undefined)       updates.price       = parsed.data.price;
  if (parsed.data.tag !== undefined)         updates.tag         = parsed.data.tag;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.images !== undefined)      updates.images      = parsed.data.images;

  if (parsed.data.sizes !== undefined) {
    updates.sizes = parsed.data.sizes;
    // Clear soldOutSizes that no longer exist in the new sizes list
    const newSet = new Set(parsed.data.sizes);
    updates.soldOutSizes = existing.soldOutSizes.filter(s => newSet.has(s));
  }

  if (parsed.data.soldOutSizes !== undefined) {
    const validSizes = new Set(updates.sizes ?? existing.sizes);
    const invalid = parsed.data.soldOutSizes.filter(s => !validSizes.has(s));
    if (invalid.length > 0) {
      res.status(400).json({ error: "مقاسات غير موجودة في هذا المنتج" });
      return;
    }
    updates.soldOutSizes = parsed.data.soldOutSizes;
  }

  if (parsed.data.discountPercent !== undefined) {
    updates.discountPercent = parsed.data.discountPercent;
    if (parsed.data.discountPercent === null) updates.discountColor = null;
  }
  if (parsed.data.discountColor !== undefined) {
    const willHaveDiscount =
      parsed.data.discountPercent !== undefined
        ? parsed.data.discountPercent !== null
        : existing.discountPercent !== null;
    if (willHaveDiscount) updates.discountColor = parsed.data.discountColor;
  }
  if (parsed.data.imagePosition !== undefined) updates.imagePosition = parsed.data.imagePosition;
  if (parsed.data.imageZoom !== undefined) updates.imageZoom = parsed.data.imageZoom;
  if (parsed.data.cardImage !== undefined) updates.cardImage = parsed.data.cardImage;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "لا توجد بيانات للتحديث" });
    return;
  }

  const [row] = await db
    .update(productsTable)
    .set(updates)
    .where(eq(productsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }
  const data = UpdateProductResponse.parse(row);
  res.json(data);
});

router.delete("/products/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params["id"]);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const deleted = await db
    .delete(productsTable)
    .where(eq(productsTable.id, id))
    .returning({ id: productsTable.id });
  if (deleted.length === 0) {
    res.status(404).json({ error: "المنتج غير موجود" });
    return;
  }
  res.status(204).end();
});

export default router;
