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
};

export type CartItem = Product & { qty: number; selectedSize?: string };


