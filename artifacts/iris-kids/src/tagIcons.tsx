import {
  Baby, Milk, Star, Cloud, Leaf, Heart, Sparkles, Shirt, Sun, Moon, Award, Feather,
  type LucideIcon,
} from "lucide-react";

/** Outline-style icons selectable for product description tags */
export const TAG_ICONS: Record<string, LucideIcon> = {
  bottle: Milk,
  baby: Baby,
  star: Star,
  cloud: Cloud,
  leaf: Leaf,
  heart: Heart,
  sparkles: Sparkles,
  shirt: Shirt,
  sun: Sun,
  moon: Moon,
  award: Award,
  feather: Feather,
};

/** Parse a stored tag — leading "[token]" maps to an outline icon */
export function parseTag(tag: string): { icon: LucideIcon | null; text: string } {
  const m = tag.match(/^\[([a-z]+)\]\s*(.*)$/);
  if (m && TAG_ICONS[m[1]]) return { icon: TAG_ICONS[m[1]], text: m[2] };
  return { icon: null, text: tag };
}
