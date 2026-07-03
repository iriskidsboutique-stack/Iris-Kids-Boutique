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
  imageDataUrl?: string;
  isCustom?: boolean;
};

export type CartItem = Product & { qty: number; selectedSize?: string };

export const CATEGORIES = [
  "أطقم للمواليد",
  "من أشهر حتى سنة",
  "فساتين مميزة",
  "عيد الأضحى 2026",
] as const;

export const BABY_SIZES = [
  "حديث الولادة",
  "0-3 أشهر",
  "3-6 أشهر",
  "6-9 أشهر",
  "9-12 أشهر",
  "12-18 أشهر",
  "18-24 أشهر",
];

export const LS_KEY = "iris_kids_custom_products";
