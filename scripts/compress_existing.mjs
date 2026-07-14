import sharp from "/home/runner/workspace/node_modules/.pnpm/sharp@0.35.3_@types+node@25.9.4/node_modules/sharp/dist/index.cjs";
import pg from "/home/runner/workspace/node_modules/.pnpm/pg@8.22.0/node_modules/pg/lib/index.js";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function compressDataUrl(dataUrl, maxSide) {
  if (!dataUrl?.startsWith("data:")) return dataUrl;
  const comma = dataUrl.indexOf(",");
  const buf = Buffer.from(dataUrl.slice(comma + 1), "base64");
  const out = await sharp(buf)
    .resize(maxSide, maxSide, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  return `data:image/webp;base64,${out.toString("base64")}`;
}

const client = await pool.connect();
try {
  const { rows } = await client.query(
    "SELECT id, card_image, images FROM products ORDER BY id"
  );
  console.log(`Found ${rows.length} products…\n`);
  let saved = 0;

  for (const row of rows) {
    let newCard = row.card_image;
    let newImages = row.images;
    let changed = false;

    if (row.card_image?.startsWith("data:")) {
      const before = row.card_image.length;
      newCard = await compressDataUrl(row.card_image, 800);
      console.log(`  id=${row.id} cardImage  ${Math.round(before/1024)}KB → ${Math.round(newCard.length/1024)}KB`);
      changed = true;
    }

    if (Array.isArray(row.images)) {
      newImages = await Promise.all(row.images.map(async (img, i) => {
        if (!img?.startsWith("data:")) return img;
        const before = img.length;
        const out = await compressDataUrl(img, 1200);
        console.log(`  id=${row.id} images[${i}]  ${Math.round(before/1024)}KB → ${Math.round(out.length/1024)}KB`);
        return out;
      }));
      changed = true;
    }

    if (changed) {
      await client.query(
        "UPDATE products SET card_image=$1, images=$2 WHERE id=$3",
        [newCard, newImages, row.id]
      );
      saved++;
    }
  }

  console.log(`\n✓ Done — updated ${saved} products.`);
} finally {
  client.release();
  await pool.end();
}
