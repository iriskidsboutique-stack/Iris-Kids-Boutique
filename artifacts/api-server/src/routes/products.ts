import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  CreateProductBody,
  CreateProductResponse,
  ListProductsResponse,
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
  const { name, category, price, tag, description, sizes, imageDataUrl } = parsed.data;
  const [row] = await db
    .insert(productsTable)
    .values({
      name,
      category,
      price,
      tag: tag ?? null,
      description: description ?? null,
      sizes,
      imageDataUrl,
    })
    .returning();
  const data = CreateProductResponse.parse(row);
  res.status(201).json(data);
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
