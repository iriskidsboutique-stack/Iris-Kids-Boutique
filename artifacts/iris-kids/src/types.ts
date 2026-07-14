export type ProductColor = { name: string; nameHe?: string; hex: string };
export type ProductType  = { name: string; nameHe?: string };

export type Product = {
  id: number;
  name: string;
  nameEn?: string;
  nameHe?: string | null;
  price: number;
  tag?: string;
  img: string;
  pos: string;
  category: string;
  description?: string;
  sizes?: string[];
  soldOutSizes?: string[];
  images?: string[];
  isCustom?: boolean;
  discountPercent?: number | null;
  discountColor?: string | null;
  imagePosition?: string | null;
  imageZoom?: number | null;
  cardImage?: string | null;
  colors?: ProductColor[] | null;
  types?: ProductType[] | null;
  sku?: string | null;
};

export const effectivePrice = (p: { price: number; discountPercent?: number | null }) =>
  p.discountPercent
    ? Math.round((p.price * (100 - p.discountPercent)) / 100)
    : p.price;

export type CartItem = Product & { qty: number; selectedSize?: string; selectedColor?: string; selectedType?: string };

/** Display name for a product in the current language (falls back to Arabic) */
export const productName = (p: { name: string; nameHe?: string | null }, lang: string) =>
  lang === "he" && p.nameHe ? p.nameHe : p.name;


