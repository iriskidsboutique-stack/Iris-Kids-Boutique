export type Product = {
  id: number;
  name: string;
  nameEn?: string;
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
};

export const effectivePrice = (p: { price: number; discountPercent?: number | null }) =>
  p.discountPercent
    ? Math.round((p.price * (100 - p.discountPercent)) / 100)
    : p.price;

export type CartItem = Product & { qty: number; selectedSize?: string };


