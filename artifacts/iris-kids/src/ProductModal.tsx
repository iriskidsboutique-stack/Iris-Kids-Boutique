import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, ShoppingBag } from "lucide-react";
import type { Product, CartItem } from "./types";

const BABY_SIZES = [
  "حديث الولادة",
  "0-3 أشهر",
  "3-6 أشهر",
  "6-9 أشهر",
  "9-12 أشهر",
  "12-18 أشهر",
  "18-24 أشهر",
];

interface Props {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export default function ProductModal({ product, onClose, onAddToCart }: Props) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  const availableSizes = product.sizes?.length ? product.sizes : BABY_SIZES;
  const hasSizes = availableSizes.length > 0;

  const handleAdd = () => {
    if (hasSizes && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 1500);
      return;
    }
    onAddToCart({ ...product, qty: 1, selectedSize: selectedSize ?? undefined });
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-end md:items-center justify-center" dir="rtl">
      <motion.div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="relative w-full md:max-w-2xl bg-background rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col"
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 260 }}
        data-testid="product-modal"
      >
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 z-10 w-8 h-8 rounded-full bg-background/80 backdrop-blur flex items-center justify-center shadow-sm hover:bg-muted transition-colors"
          data-testid="btn-close-modal"
        >
          <X className="w-4 h-4 text-foreground/60" />
        </button>

        <div className="overflow-y-auto flex-1">
          {/* Product image */}
          <div className="w-full aspect-[4/3] md:aspect-[16/9] overflow-hidden relative bg-muted">
            {product.imageDataUrl ? (
              <img
                src={product.imageDataUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url(${product.img})`,
                  backgroundSize: "300% 400%",
                  backgroundPosition: product.pos,
                }}
              />
            )}
            {product.tag && (
              <span className="absolute top-3 right-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full shadow">
                {product.tag}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="px-5 pt-5 pb-2 space-y-4">
            {/* Name + price */}
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-serif text-2xl font-bold text-primary leading-snug">
                {product.name}
              </h2>
              <span className="font-serif text-2xl font-bold text-primary shrink-0">
                ₪{product.price}
              </span>
            </div>

            {/* Category */}
            <span className="inline-block text-xs text-foreground/40 border border-border/50 rounded-full px-3 py-1 font-sans">
              {product.category}
            </span>

            {/* Description */}
            {product.description && (
              <div className="bg-muted/50 rounded-2xl p-4">
                <p className="text-sm md:text-base text-foreground/70 leading-relaxed font-sans">
                  {product.description}
                </p>
              </div>
            )}

            {/* Size selector */}
            {hasSizes && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-primary font-serif">اختاري المقاس</p>
                  {sizeError && (
                    <motion.span
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="text-xs text-red-500 font-sans"
                    >
                      ⚠ الرجاء اختيار المقاس
                    </motion.span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map(size => (
                    <button
                      key={size}
                      onClick={() => { setSelectedSize(size); setSizeError(false); }}
                      className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                        selectedSize === size
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-card text-foreground/70 border-border/60 hover:border-primary/40"
                      }`}
                      data-testid={`size-btn-${size}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Add to cart button */}
        <div className="px-5 py-5 border-t border-border/30 bg-background">
          <button
            onClick={handleAdd}
            className={`w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition-all ${
              added
                ? "bg-green-500/15 text-green-600 border border-green-400/30"
                : sizeError
                ? "bg-red-500/10 text-red-500 border border-red-300/40"
                : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 shadow-md"
            }`}
            data-testid="btn-add-modal"
          >
            {added ? (
              "✓ تمت الإضافة للسلة"
            ) : (
              <>
                <Plus className="w-4 h-4" />
                أضيفي للسلة
                {selectedSize && (
                  <span className="text-primary-foreground/60 text-sm font-normal">
                    — {selectedSize}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
