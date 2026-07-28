import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { GoogleGenAI } from "@google/genai";
import { db, productsTable } from "@workspace/db";
import {
  CreateProductBody,
  CreateProductResponse,
  ExtendProductImageBody,
  ExtendProductImageResponse,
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

router.post("/products", requireAdmin, async (req, res, next) => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "بيانات المنتج غير صالحة", details: parsed.error.message });
    return;
  }
  const { name, nameHe, category, price, tag, description, sizes, soldOutSizes, images, discountPercent, discountColor, imagePosition, imageZoom, cardImage, colors, types, sku } = parsed.data;

  // Diagnostic: log request shape to help identify errors
  req.log.info({
    name, category, price, sizes,
    imageCount: images.length,
    imageSizes: images.map(img => Math.round(img.length / 1024) + "KB"),
    cardImageSize: cardImage ? Math.round(cardImage.length / 1024) + "KB" : null,
    imageZoom, sku,
  }, "POST /products payload shape");

  try {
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
        colors: colors ?? null,
        types: types ?? null,
        sku: sku ?? null,
      })
      .returning();
    // Safe parse so a Zod schema mismatch returns the raw row instead of throwing
    const parsed2 = CreateProductResponse.safeParse(row);
    if (!parsed2.success) {
      req.log.warn({ issues: parsed2.error.message, row }, "POST /products: response schema mismatch — returning raw row");
      res.status(201).json(row);
    } else {
      res.status(201).json(parsed2.data);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, `POST /products DB error: ${msg}`);
    next(err);
  }
});

router.patch("/products/:id", requireAdmin, async (req, res, next) => {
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
  if (parsed.data.colors !== undefined) updates.colors = parsed.data.colors;
  if (parsed.data.types !== undefined) updates.types = parsed.data.types;
  if (parsed.data.sku !== undefined) updates.sku = parsed.data.sku;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "لا توجد بيانات للتحديث" });
    return;
  }

  try {
    const [row] = await db
      .update(productsTable)
      .set(updates)
      .where(eq(productsTable.id, id))
      .returning();
    if (!row) {
      res.status(404).json({ error: "المنتج غير موجود" });
      return;
    }
    const parsed2 = UpdateProductResponse.safeParse(row);
    if (!parsed2.success) {
      req.log.warn({ issues: parsed2.error.message, id }, "PATCH /products: response schema mismatch — returning raw row");
      res.json(row);
    } else {
      res.json(parsed2.data);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, `PATCH /products/${id} DB error: ${msg}`);
    next(err);
  }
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

const EXTEND_PROMPT =
  "Zoom out from this photo as if the photographer stepped back and took the same picture from further away. " +
  "Keep the exact same subject, outfit, pose, colors, lighting, and photographic style completely unchanged in the center. " +
  "Naturally extend the surrounding scene (background, blanket, floor, props) outward in all directions so more of the environment is visible. " +
  "Do not add any new people, text, or watermarks. Output a single photorealistic image with a 4:3 landscape aspect ratio.";

router.post("/products/extend-image", requireAdmin, async (req, res) => {
  const parsed = ExtendProductImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "صورة غير صالحة" });
    return;
  }
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/.exec(parsed.data.image);
  if (!match || !match[1] || !match[2]) {
    res.status(400).json({ error: "صيغة الصورة غير مدعومة" });
    return;
  }
  const [, mimeType, base64Data] = match;

  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    req.log.error("GEMINI_API_KEY is not configured");
    res.status(500).json({ error: "خدمة الذكاء الاصطناعي غير مهيأة" });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: EXTEND_PROMPT },
          ],
        },
      ],
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((p) => p.inlineData?.data);
    if (!imagePart?.inlineData?.data) {
      req.log.warn({ parts: parts.length }, "Gemini returned no image");
      res.status(422).json({ error: "لم ينجح توليد الصورة — حاولي مرة أخرى" });
      return;
    }
    const outMime = imagePart.inlineData.mimeType ?? "image/png";
    const data = ExtendProductImageResponse.parse({
      image: `data:${outMime};base64,${imagePart.inlineData.data}`,
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Gemini image extension failed");
    res.status(422).json({ error: "لم ينجح توليد الصورة — حاولي مرة أخرى" });
  }
});

export default router;
