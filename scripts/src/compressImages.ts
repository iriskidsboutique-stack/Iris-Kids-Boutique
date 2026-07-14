import sharp from "sharp";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { products } from "../../lib/db/src/schema/products";
import { eq } from "drizzle-orm";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function compressBase64(dataUrl: string, maxSide = 1200): Promise<string> {
  const comma = dataUrl.indexOf(",");
  if (comma === -1) return dataUrl; // not a data URL, skip
  const base64 = dataUrl.slice(comma + 1);
  const buf = Buffer.from(base64, "base64");

  const compressed = await sharp(buf)
    .resize(maxSide, maxSide, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  return `data:image/webp;base64,${compressed.toString("base64")}`;
}

async function run() {
  const rows = await db.select({
    id: products.id,
    images: products.images,
    cardImage: products.cardImage,
  }).from(products);

  console.log(`Processing ${rows.length} products…`);
  let total = 0;

  for (const row of rows) {
    let changed = false;
    let newCardImage = row.cardImage;
    let newImages = row.images as string[] | null;

    if (row.cardImage?.startsWith("data:")) {
      const before = row.cardImage.length;
      newCardImage = await compressBase64(row.cardImage, 800);
      console.log(`  #${row.id} cardImage: ${Math.round(before / 1024)}KB → ${Math.round(newCardImage.length / 1024)}KB`);
      changed = true;
    }

    if (Array.isArray(row.images)) {
      newImages = await Promise.all(
        (row.images as string[]).map(async (img: string, i: number) => {
          if (!img?.startsWith("data:")) return img;
          const before = img.length;
          const compressed = await compressBase64(img, 1200);
          console.log(`  #${row.id} images[${i}]: ${Math.round(before / 1024)}KB → ${Math.round(compressed.length / 1024)}KB`);
          return compressed;
        })
      );
      changed = true;
    }

    if (changed) {
      await db.update(products).set({
        cardImage: newCardImage,
        images: newImages,
      }).where(eq(products.id, row.id));
      total++;
    }
  }

  console.log(`\nDone — compressed ${total} products.`);
  await pool.end();
}

run().catch(e => { console.error(e); process.exit(1); });
