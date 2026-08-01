import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { X, Plus, ZoomIn } from "lucide-react";
import { effectivePrice, productName, type Product, type CartItem, type ProductColor, type ProductType } from "./types";
import { parseTag } from "./tagIcons";
import { useLang } from "./i18n";

interface Props {
  product: Product;
  categoryLabel?: string;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

/** Split description into tags — stored as pipe-separated by admin */
function descriptionToTags(text: string): string[] {
  return text.split("|").map(s => s.trim()).filter(Boolean);
}

export default function ProductModal({ product, categoryLabel, onClose, onAddToCart }: Props) {
  const { lang, t } = useLang();
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(null);
  const [selectedType, setSelectedType]   = useState<ProductType | null>(null);
  const [added, setAdded] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [colorError, setColorError] = useState(false);
  const [typeError, setTypeError] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  // ── Drag-to-dismiss (entire image area) ─────────────────────────────────
  const modalRef        = useRef<HTMLDivElement>(null);
  const dragY0          = useRef(0);
  const dragX0          = useRef(0);
  const dragDelta       = useRef(0);
  const dragStartTime   = useRef(0);
  const isDragging      = useRef(false);
  const directionLocked = useRef<"vertical" | "horizontal" | null>(null);

  const onImageTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) return;   // ignore pinch / multi-touch
    if (lightboxOpen) return;            // lightbox handles its own gestures
    const touch = e.touches[0]!;
    dragY0.current          = touch.clientY;
    dragX0.current          = touch.clientX;
    dragDelta.current       = 0;
    dragStartTime.current   = performance.now();
    isDragging.current      = true;
    directionLocked.current = null;
    if (modalRef.current) modalRef.current.style.transition = "none";
  };

  const onImageTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return;
    if (e.touches.length > 1) {
      // Multi-touch started mid-drag — cancel and reset
      isDragging.current = false;
      if (modalRef.current) { modalRef.current.style.transition = ""; modalRef.current.style.transform = ""; }
      return;
    }
    if (lightboxOpen) return;
    const touch  = e.touches[0]!;
    const deltaY = touch.clientY - dragY0.current;
    const deltaX = touch.clientX - dragX0.current;

    // Lock direction once we have 8px of movement
    if (directionLocked.current === null) {
      if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
        directionLocked.current = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
      }
      return; // wait until direction is clear before moving the modal
    }
    if (directionLocked.current === "horizontal") return; // horizontal swipe — pass through
    if (deltaY <= 0) return;                              // upward — ignore

    dragDelta.current = deltaY;
    if (modalRef.current) modalRef.current.style.transform = `translateY(${deltaY}px)`;
  };

  const onImageTouchEnd = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    const delta    = dragDelta.current;
    const elapsed  = performance.now() - dragStartTime.current;
    const velocity = elapsed > 0 ? delta / elapsed : 0; // px/ms
    const height   = modalRef.current?.offsetHeight ?? 400;
    // Dismiss: dragged > 70px OR fast flick (≥ 0.4 px/ms with ≥ 20px movement)
    const shouldDismiss = delta > 70 || (velocity >= 0.4 && delta >= 20);
    if (shouldDismiss) {
      if (modalRef.current) {
        modalRef.current.style.transition = "transform 0.25s ease-in";
        modalRef.current.style.transform  = `translateY(${height}px)`;
      }
      setTimeout(onClose, 240);
    } else {
      if (modalRef.current) {
        const el = modalRef.current;
        el.style.transition = "transform 0.4s cubic-bezier(0.34,1.56,0.64,1)";
        el.style.transform  = "translateY(0)";
        setTimeout(() => { el.style.transition = ""; el.style.transform = ""; }, 400);
      }
    }
  };
  // ─────────────────────────────────────────────────────────────────────────

  const images = product.images?.length ? product.images : [];
  const availableSizes = product.sizes ?? [];
  const soldOut = new Set(product.soldOutSizes ?? []);
  const hasSizes = availableSizes.length > 0;
  const allSoldOut = hasSizes && availableSizes.every(s => soldOut.has(s));
  const hasColors = (product.colors?.length ?? 0) > 0;
  const hasTypes  = (product.types?.length ?? 0) > 0;

  const colorLabel = (c: ProductColor) => lang === "he" && c.nameHe ? c.nameHe : c.name;
  const typeLabel  = (tp: ProductType)  => lang === "he" && tp.nameHe ? tp.nameHe : tp.name;

  const handleAdd = () => {
    if (allSoldOut) return;
    let hasError = false;
    if (hasSizes && !selectedSize) { setSizeError(true); setTimeout(() => setSizeError(false), 1500); hasError = true; }
    if (hasColors && !selectedColor) { setColorError(true); setTimeout(() => setColorError(false), 1500); hasError = true; }
    if (hasTypes  && !selectedType)  { setTypeError(true);  setTimeout(() => setTypeError(false),  1500); hasError = true; }
    if (hasError) return;
    onAddToCart({
      ...product,
      qty: 1,
      selectedSize: selectedSize ?? undefined,
      selectedColor: selectedColor ? colorLabel(selectedColor) : undefined,
      selectedType:  selectedType  ? typeLabel(selectedType)   : undefined,
    });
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
        ref={modalRef}
        className="relative w-full md:max-w-2xl bg-background rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col"
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 260 }}
        data-testid="product-modal"
      >
        <div className="overflow-y-auto flex-1">
          {/* Product image gallery — entire area is draggable to dismiss on mobile */}
          <div
            className="w-full relative overflow-hidden aspect-[4/3] md:touch-auto"
            style={{ touchAction: "none" }}
            onTouchStart={onImageTouchStart}
            onTouchMove={onImageTouchMove}
            onTouchEnd={onImageTouchEnd}
          >
            {/* Drag handle — visual indicator only, gesture is handled by the container */}
            <div className="absolute top-0 left-0 right-0 flex justify-center pt-2.5 z-20 md:hidden pointer-events-none">
              <div className="w-10 h-1 rounded-full bg-white/60" />
            </div>

            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full bg-black/20 backdrop-blur flex items-center justify-center shadow-sm hover:bg-black/30 transition-colors"
              data-testid="btn-close-modal"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            {images.length > 0 ? (
              <img
                src={images[activeImage] ?? images[0]}
                alt={productName(product, lang)}
                className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
                style={{
                  objectPosition: product.imagePosition ?? "50% 50%",
                  transform: `scale(${product.imageZoom ?? 1})`,
                  transformOrigin: product.imagePosition ?? "50% 50%",
                }}
                onClick={() => { setLightboxOpen(true); setZoomed(false); }}
                data-testid="modal-main-image"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full" style={{ backgroundColor: "hsl(40 30% 99%)" }} />
            )}
            {product.discountPercent ? (
              <span
                className="absolute top-3 right-3 text-white text-sm font-bold px-3 py-1 rounded-full shadow"
                style={{ backgroundColor: product.discountColor || "#dc2626" }}
                data-testid="modal-discount-badge"
              >
                {t("discount")} {product.discountPercent}%
              </span>
            ) : product.tag ? (
              <span className="absolute top-3 right-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full shadow">
                {product.tag}
              </span>
            ) : null}
            {allSoldOut && (
              <span className="absolute bottom-3 right-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                {t("soldOut")}
              </span>
            )}
            {images.length > 0 && (
              <button
                onClick={() => { setLightboxOpen(true); setZoomed(false); }}
                className="absolute bottom-3 left-3 z-20 w-9 h-9 rounded-full bg-black/25 backdrop-blur flex items-center justify-center shadow-sm hover:bg-black/40 transition-colors"
                aria-label="zoom"
                data-testid="btn-zoom-image"
              >
                <ZoomIn className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
              </button>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-2 px-5 pt-3 overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                    activeImage === i ? "border-primary shadow-sm" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                  data-testid={`thumb-${i}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Info */}
          <div className="px-5 pt-2.5 pb-1 space-y-2">

            {/* 1. Title */}
            <h2
              className="font-serif text-xl md:text-2xl font-bold text-primary leading-snug"
              dir="rtl"
              style={{ unicodeBidi: "isolate" }}
            >
              {productName(product, lang)}
            </h2>

            {/* 2. Price — directly under title, right-aligned, side-by-side */}
            {product.discountPercent ? (
              <div className="flex items-center gap-2.5" dir="rtl">
                <span
                  className="font-bold text-xl md:text-2xl font-sans shrink-0 whitespace-nowrap"
                  dir="ltr"
                  style={{ color: product.discountColor || "#dc2626" }}
                  data-testid="modal-discounted-price"
                >
                  ₪{effectivePrice(product)}
                </span>
                <span
                  className="text-base text-foreground/40 line-through font-sans shrink-0 whitespace-nowrap"
                  dir="ltr"
                >
                  ₪{product.price}
                </span>
              </div>
            ) : (
              <span
                className="font-sans text-xl md:text-2xl font-bold text-primary block whitespace-nowrap text-right"
                dir="ltr"
              >
                ₪{product.price}
              </span>
            )}

            {/* Category pill */}
            <span className="inline-block text-xs text-foreground/40 border border-border/50 rounded-full px-3 py-1 font-sans">
              {categoryLabel ?? product.category}
            </span>

            {/* 3. Description tags — icon/emoji + text strip, framed by thin dividers */}
            {product.description && descriptionToTags(product.description).length > 0 && (
              <div className="border-b border-border/60 pb-3.5">
                <div
                  className="flex flex-nowrap text-sm md:text-base"
                  style={{ alignItems: "center", justifyContent: "center", lineHeight: 1, gap: "0px", color: "hsl(220 20% 32%)", whiteSpace: "nowrap" }}
                  dir="rtl"
                >
                  {descriptionToTags(product.description).map((tag, i, arr) => {
                    const { icon: Icon, text } = parseTag(tag);
                    return (
                      <span
                        key={i}
                        style={{ display: "inline-flex", alignItems: "center", lineHeight: 1, whiteSpace: "nowrap" }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", lineHeight: 1, gap: "6px" }}>
                          <span className="font-serif" style={{ lineHeight: 1 }}>{text}</span>
                          {Icon && <Icon style={{ width: "1.15em", height: "1.15em", flexShrink: 0 }} strokeWidth={1.5} />}
                        </span>
                        {i < arr.length - 1 && (
                          <span
                            aria-hidden="true"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              lineHeight: 1,
                              margin: "0 8px",
                              color: "hsl(220 15% 70%)",
                              fontWeight: 300,
                              userSelect: "none",
                            }}
                          >|</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Color selector */}
            {hasColors && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-primary font-serif">
                    {lang === "he" ? "בחרי צבע" : "اختاري اللون"}
                    {selectedColor && (
                      <span className="mr-2 text-foreground/50 font-normal text-xs font-sans">— {colorLabel(selectedColor)}</span>
                    )}
                  </p>
                  {colorError && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500 font-sans">
                      {lang === "he" ? "נא לבחור צבע" : "اختاري لوناً أولاً"}
                    </motion.span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors!.map((c, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedColor(c)}
                      title={colorLabel(c)}
                      data-testid={`color-btn-${i}`}
                      className={`relative w-9 h-9 rounded-full border-2 transition-all shadow-sm ${
                        selectedColor === c
                          ? "border-primary scale-110 ring-2 ring-primary/30 ring-offset-1"
                          : "border-border/40 hover:scale-105 hover:border-primary/40"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Type selector */}
            {hasTypes && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-primary font-serif">
                    {lang === "he" ? "בחרי סוג" : "اختاري النوع"}
                  </p>
                  {typeError && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500 font-sans">
                      {lang === "he" ? "נא לבחור סוג" : "اختاري نوعاً أولاً"}
                    </motion.span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.types!.map((tp, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedType(tp)}
                      data-testid={`type-btn-${i}`}
                      className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                        selectedType === tp
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-card text-foreground/70 border-border/60 hover:border-primary/40"
                      }`}
                    >
                      {typeLabel(tp)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size selector */}
            {hasSizes && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-primary font-serif">{t("chooseSize")}</p>
                  {sizeError && (
                    <motion.span
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="text-xs text-red-500 font-sans"
                    >
                      {t("pleaseChooseSize")}
                    </motion.span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map(size => {
                    const isSoldOut = soldOut.has(size);
                    return (
                      <button
                        key={size}
                        disabled={isSoldOut}
                        onClick={() => { setSelectedSize(size); setSizeError(false); }}
                        className={`relative px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                          isSoldOut
                            ? "bg-muted/60 text-foreground/25 border-border/40 line-through cursor-not-allowed"
                            : selectedSize === size
                            ? "bg-primary text-primary-foreground border-primary shadow-sm"
                            : "bg-card text-foreground/70 border-border/60 hover:border-primary/40"
                        }`}
                        data-testid={`size-btn-${size}`}
                      >
                        {size}
                        {isSoldOut && (
                          <span className="no-underline absolute -top-2 -left-2 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ textDecoration: "none" }}>
                            {t("sizeSoldOut")}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Add to cart button */}
        <div className="px-5 py-5 border-t border-border/30 bg-background">
          <button
            onClick={handleAdd}
            disabled={allSoldOut}
            dir="rtl"
            className={`w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition-all ${
              added
                ? "bg-green-500/15 text-green-600 border border-green-400/30"
                : allSoldOut
                ? "bg-muted text-foreground/30 cursor-not-allowed"
                : sizeError
                ? "bg-red-500/10 text-red-500 border border-red-300/40"
                : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 shadow-md"
            }`}
            data-testid="btn-add-modal"
          >
            {added ? (
              t("addedToCart")
            ) : allSoldOut ? (
              t("soldOut")
            ) : (
              <>
                {t("addToCart")}
                <Plus className="w-4 h-4" />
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

      {/* Fullscreen image lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[300] bg-black/95 flex items-center justify-center overflow-hidden"
          onClick={() => { setLightboxOpen(false); setZoomed(false); }}
          data-testid="image-lightbox"
        >
          <button
            onClick={() => { setLightboxOpen(false); setZoomed(false); }}
            className="absolute top-4 left-4 z-30 w-10 h-10 rounded-full bg-white/15 backdrop-blur flex items-center justify-center hover:bg-white/25 transition-colors"
            data-testid="btn-close-lightbox"
          >
            <X className="w-5 h-5 text-white" />
          </button>
          <motion.img
            src={images[activeImage] ?? images[0] ?? product.img}
            alt={productName(product, lang)}
            onClick={(e) => { e.stopPropagation(); setZoomed(z => !z); }}
            animate={zoomed ? { scale: 2.2 } : { scale: 1, x: 0, y: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            drag={zoomed}
            dragElastic={0.15}
            dragConstraints={{ left: -300, right: 300, top: -400, bottom: 400 }}
            dragMomentum={false}
            className="max-w-full max-h-full object-contain select-none"
            style={{ cursor: zoomed ? "grab" : "zoom-in", touchAction: "none" }}
            draggable={false}
            data-testid="lightbox-image"
          />
          {images.length > 1 && (
            <div
              className="absolute bottom-5 left-0 right-0 flex justify-center gap-2 z-30"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => { setActiveImage(i); setZoomed(false); }}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    activeImage === i ? "border-white" : "border-transparent opacity-50 hover:opacity-90"
                  }`}
                  data-testid={`lightbox-thumb-${i}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
