import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ShoppingBag, Plus, Minus, X,
  ChevronRight, ChevronLeft, Menu, User, Settings,
} from "lucide-react";
import { FaWhatsapp, FaInstagram, FaTiktok, FaFacebook } from "react-icons/fa";

import logoImg from "@assets/Screenshot_2026-06-26-19-27-37-167_com.miui.gallery-edit_1783084395981.jpg";
import navyProductsImg from "@assets/IMG_20260626_181816_1783084395996.jpg";
import pastelProductsImg from "@assets/IMG_20260626_181839_1783084396011.jpg";

import { useListProducts, useListHeroSlides, useListCategories } from "@workspace/api-client-react";
import ProductModal from "./ProductModal";
import AdminPanel from "./AdminPanel";
import { effectivePrice, productName, type Product, type CartItem } from "./types";
import { LangProvider, useLang, type TKey } from "./i18n";

/* ─── constants ─────────────────────────────── */
const WA_NUMBER = "972532848832";
const WA_BASE   = `https://wa.me/${WA_NUMBER}`;

/* ─── data ───────────────────────────────────── */
const announcementKeys: TKey[] = ["ticker1", "ticker2"];

type Slide = {
  img: string;
  pos: string;
  overlay: string;
  title: string;
  titleHe?: string | null;
  subtitle?: string | null;
  subtitleHe?: string | null;
  cta?: string | null;
  ctaHe?: string | null;
  cat?: string | null;
  promoText?: string | null;
  promoTextHe?: string | null;
  promoColor?: string | null;
  textAlign?: string | null;
  titleSize?: string | null;
  titleFont?: string | null;
  textRows?: Array<{text: string; textHe?: string | null; align?: string | null; font?: string | null; size?: string | null}> | null;
};

const defaultHeroSlides: Slide[] = [
  {
    img:      navyProductsImg,
    pos:      "50% 30%",
    overlay:  "from-primary/18 via-primary/5 to-transparent",
    title:    "أطقم المواليد",
    titleHe:  "סטים ליילודים",
    subtitle: "أناقة من اليوم الأول — قطن ناعم وتفاصيل راقية",
    subtitleHe: "אלגנטיות מהיום הראשון — כותנה רכה ופרטים מוקפדים",
    cta:      "اكتشفي التشكيلة",
    ctaHe:    "לגלות את הקולקציה",
    cat:      "أطقم للمواليد",
  },
  {
    img:      pastelProductsImg,
    pos:      "50% 40%",
    overlay:  "from-primary/15 via-primary/5 to-transparent",
    title:    "تشكيلة البنات",
    titleHe:  "קולקציית הבנות",
    subtitle: "ألوان باستيل ناعمة — رومبر وفساتين مميزة",
    subtitleHe: "צבעי פסטל עדינים — רומפרים ושמלות מיוחדות",
    cta:      "تسوقي الآن",
    ctaHe:    "לקנייה עכשיו",
    cat:      "فساتين مميزة",
  },
];

/** Pick Hebrew variant when in Hebrew mode, falling back to Arabic */
const loc = (lang: string, ar: string | null | undefined, he: string | null | undefined) =>
  (lang === "he" && he) ? he : ar;

const fallbackCardImages = [
  { img: navyProductsImg,   pos: "50% 15%" },
  { img: pastelProductsImg, pos: "50% 50%" },
  { img: navyProductsImg,   pos: "50% 90%" },
  { img: pastelProductsImg, pos: "50% 85%" },
];

/* ─── helpers ────────────────────────────────── */
function buildWAMessage(cart: CartItem[], t: (k: TKey) => string, lang: string) {
  const lines = cart.map(i =>
    `• ${i.sku ? `[${i.sku}] ` : ""}${productName(i, lang)}${i.selectedSize ? ` (${i.selectedSize})` : ""}${i.selectedColor ? ` / ${i.selectedColor}` : ""}${i.selectedType ? ` / ${i.selectedType}` : ""} × ${i.qty} — ₪${effectivePrice(i) * i.qty}${i.discountPercent ? ` (${t("waDiscount")} ${i.discountPercent}%)` : ""}`
  );
  const total = cart.reduce((s, i) => s + effectivePrice(i) * i.qty, 0);
  const msg   = [
    t("waHello"),
    t("waWant"),
    "", ...lines, "",
    `${t("waTotal")}: ₪${total}`,
    "", t("waConfirm"),
  ].join("\n");
  return `${WA_BASE}?text=${encodeURIComponent(msg)}`;
}

/* ─── ornament ───────────────────────────────── */
const GoldOrnament = () => (
  <div className="gold-divider text-secondary text-opacity-60 py-2">
    <svg width="60" height="14" viewBox="0 0 60 14" fill="none" className="opacity-60">
      <path d="M0 7 Q15 1 30 7 Q45 13 60 7" stroke="currentColor" strokeWidth="1" fill="none"/>
      <circle cx="30" cy="7" r="3" fill="currentColor"/>
      <circle cx="8" cy="7" r="1.5" fill="currentColor"/>
      <circle cx="52" cy="7" r="1.5" fill="currentColor"/>
    </svg>
  </div>
);

/* ─── nav drawer ─────────────────────────────── */
function NavDrawer({ links, onClose, onSelect }: {
  links: { label: string; cat: string }[];
  onClose: () => void;
  onSelect: (cat: string) => void;
}) {
  const { lang, setLang, t } = useLang();
  const drawerLinks = [
    { label: t("home"),        cat: "home" },
    { label: t("newArrivals"), cat: "الكل" },
    ...links,
  ];
  return (
    <div className="fixed inset-0 z-[300] flex justify-end" dir="rtl">
      {/* backdrop */}
      <motion.div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      {/* drawer panel — slides from right */}
      <motion.div
        className="relative w-[82vw] max-w-[340px] h-full bg-background flex flex-col shadow-2xl"
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 280 }}
        data-testid="nav-drawer"
      >
        {/* top bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
          <img src={logoImg} alt="Iris Kids Boutique" className="w-12 h-12 object-contain" />
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
            data-testid="btn-close-nav"
          >
            <X className="w-5 h-5 text-foreground/50" />
          </button>
        </div>

        {/* login row */}
        <button className="flex items-center justify-end gap-3 px-6 py-4 border-b border-border/30 hover:bg-muted/60 transition-colors">
          <span className="text-lg font-serif text-primary">{t("login")}</span>
          <User className="w-5 h-5 text-secondary" strokeWidth={1.5} />
        </button>

        {/* category links */}
        <nav className="flex-1 overflow-y-auto py-3">
          {drawerLinks.map((link, i) => (
            <button
              key={link.label}
              type="button"
              onClick={() => {
                onSelect(link.cat);
                onClose();
              }}
              className="w-full flex items-center justify-end gap-3 px-6 py-4 text-right border-b border-border/20 active:bg-muted transition-colors"
              data-testid={`drawer-link-${link.cat}`}
            >
              <span className="text-xl font-serif text-primary">
                {link.label}
              </span>
              <ChevronLeft className="w-4 h-4 text-foreground/25" />
            </button>
          ))}
        </nav>

        {/* footer — WhatsApp + language */}
        <div className="border-t border-border/30 px-5 py-5 space-y-3">
          <a
            href={WA_BASE} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2.5 w-full bg-[#25D366] text-white py-3 rounded-2xl font-bold text-base hover:bg-[#1db954] transition-colors"
          >
            <FaWhatsapp className="w-5 h-5" />
            {t("waContact")}
          </a>
          <button
            onClick={() => setLang(lang === "ar" ? "he" : "ar")}
            className="flex items-center justify-center gap-2 text-sm text-foreground/60 hover:text-foreground w-full py-2 rounded-xl hover:bg-muted/60 transition-colors"
            data-testid="btn-lang-toggle"
          >
            <span>🌐</span>
            <span className="font-sans">{t("langName")}</span>
            <span className="text-foreground/30">·</span>
            <span className="font-sans font-semibold text-secondary">{t("langSwitch")}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── cart drawer ────────────────────────────── */
const cartLineKey = (item: CartItem) => `${item.id}-${item.selectedSize ?? ""}-${item.selectedColor ?? ""}-${item.selectedType ?? ""}`;

function CartDrawer({ cart, onClose, onAdd, onRemove, onDelete }: {
  cart: CartItem[]; onClose: () => void;
  onAdd: (key: string) => void; onRemove: (key: string) => void; onDelete: (key: string) => void;
}) {
  const { lang, t } = useLang();
  const total = cart.reduce((s, i) => s + effectivePrice(i) * i.qty, 0);
  const count = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="fixed inset-0 z-[200] flex">
      <motion.div className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="absolute right-0 top-0 h-full w-full max-w-[400px] bg-background flex flex-col shadow-2xl border-r border-secondary/20"
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 260 }}
        data-testid="cart-drawer"
      >
        {/* header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-primary" strokeWidth={1.5} />
            <h2 className="font-serif text-xl font-semibold text-primary">{t("cartTitle")}</h2>
            {count > 0 && (
              <span className="bg-primary text-primary-foreground text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {count}
              </span>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors" data-testid="btn-close-cart">
            <X className="w-4 h-4 text-foreground/50" />
          </button>
        </div>

        {/* items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full pb-20 gap-4 text-center">
              <ShoppingBag className="w-16 h-16 text-border" strokeWidth={0.8} />
              <p className="text-foreground/40 text-base font-sans">{t("cartEmpty")}</p>
              <button onClick={onClose} className="text-sm text-secondary underline underline-offset-2 font-medium">
                {t("browseProducts")}
              </button>
            </div>
          ) : (
            cart.map(item => {
              const key = cartLineKey(item);
              return (
              <div key={key} className="flex gap-3 p-3 bg-card rounded-2xl border border-border/50" data-testid={`cart-item-${item.id}`}>
                {/* product thumbnail */}
                <div className="w-20 h-24 rounded-xl overflow-hidden shrink-0">
                  {item.images?.[0] ? (
                    <img src={item.images[0]} alt={productName(item, lang)} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full" style={{
                      backgroundImage: `url(${item.img})`,
                      backgroundSize: "300% 400%",
                      backgroundPosition: item.pos,
                    }} />
                  )}
                </div>
                {/* info */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div>
                    <p className="font-serif text-sm font-semibold text-primary leading-snug">{productName(item, lang)}</p>
                    <p className="text-xs text-foreground/50 mt-0.5 font-sans">
                      {item.discountPercent ? (
                        <>
                          <span className="line-through text-foreground/30">₪{item.price}</span>{" "}
                          <span className="font-bold" style={{ color: item.discountColor || "#dc2626" }}>₪{effectivePrice(item)}</span> / {t("perPiece")}
                        </>
                      ) : (
                        <>₪{item.price} / {t("perPiece")}</>
                      )}
                      {item.selectedSize && <span className="text-secondary font-medium"> • {item.selectedSize}</span>}
                      {item.selectedColor && <span className="text-secondary font-medium"> • {item.selectedColor}</span>}
                      {item.selectedType  && <span className="text-secondary font-medium"> • {item.selectedType}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => onRemove(key)} className="w-7 h-7 rounded-full bg-muted hover:bg-muted/70 flex items-center justify-center transition-colors border border-border/40" data-testid={`qty-minus-${item.id}`}>
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-bold w-5 text-center text-primary">{item.qty}</span>
                    <button onClick={() => onAdd(key)} className="w-7 h-7 rounded-full bg-muted hover:bg-muted/70 flex items-center justify-center transition-colors border border-border/40" data-testid={`qty-plus-${item.id}`}>
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {/* price + delete */}
                <div className="flex flex-col items-end justify-between shrink-0 py-0.5">
                  <button onClick={() => onDelete(key)} className="text-foreground/20 hover:text-red-400 transition-colors" data-testid={`delete-item-${item.id}`}>
                    <X className="w-4 h-4" />
                  </button>
                  <p className="font-bold text-primary text-base">₪{effectivePrice(item) * item.qty}</p>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* footer */}
        {cart.length > 0 && (
          <div className="px-5 pb-6 pt-4 border-t border-border space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-foreground/60 font-sans text-sm">{t("total")}</span>
              <span className="font-serif text-2xl font-bold text-primary">₪{total}</span>
            </div>
            <a
              href={buildWAMessage(cart, t, lang)}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#1db954] active:scale-95 active:opacity-80 transition-all shadow-md"
              data-testid="btn-send-order"
            >
              <FaWhatsapp className="w-6 h-6" />
              {t("sendOrder")}
            </a>
            <p className="text-center text-xs text-foreground/35">{t("waAutoNote")}</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ─── app ────────────────────────────────────── */
export default function App() {
  return (
    <LangProvider>
      <AppInner />
    </LangProvider>
  );
}

function AppInner() {
  const { lang, t } = useLang();
  const [cart, setCart]               = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem("iris_cart") ?? "[]"); } catch { return []; }
  });
  const [cartOpen, setCartOpen]       = useState(false);
  const [menuOpen, setMenuOpen]       = useState(false);
  const [adminOpen, setAdminOpen]     = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const { data: apiProducts, isPending: isProductsPending, isError: isProductsError, refetch: refetchProducts } = useListProducts();
  useEffect(() => {
    if (apiProducts && apiProducts.length > 0) {
      try { localStorage.setItem("iris_products_cache", JSON.stringify(apiProducts)); } catch {}
    }
  }, [apiProducts]);
  const { data: apiSlides } = useListHeroSlides();
  useEffect(() => {
    if (apiSlides && apiSlides.length > 0) {
      try { localStorage.setItem("iris_slides_cache", JSON.stringify(apiSlides)); } catch {}
    }
  }, [apiSlides]);
  const { data: apiCategories } = useListCategories();

  const rawProducts = useMemo(() => {
    if (apiProducts && apiProducts.length > 0) return apiProducts;
    try { const s = localStorage.getItem("iris_products_cache"); return s ? JSON.parse(s) : null; } catch { return null; }
  }, [apiProducts]);

  const rawSlides = useMemo(() => {
    if (apiSlides && apiSlides.length > 0) return apiSlides;
    try { const s = localStorage.getItem("iris_slides_cache"); return s ? JSON.parse(s) : null; } catch { return null; }
  }, [apiSlides]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const customProducts: Product[] = (rawProducts ?? []).map((p: any) => ({
    id: p.id,
    name: p.name,
    nameHe: p.nameHe,
    price: p.price,
    tag: p.tag ?? undefined,
    img: p.images[0] ?? "",
    pos: "50% 50%",
    category: p.category,
    description: p.description ?? undefined,
    sizes: p.sizes,
    soldOutSizes: p.soldOutSizes,
    images: p.images,
    isCustom: true,
    discountPercent: p.discountPercent,
    discountColor: p.discountColor,
    imagePosition: p.imagePosition,
    imageZoom: p.imageZoom,
    cardImage: p.cardImage,
    colors: p.colors ? (() => { try { return JSON.parse(p.colors!); } catch { return null; } })() : null,
    types: p.types ? (() => { try { return JSON.parse(p.types!); } catch { return null; } })() : null,
    sku: p.sku ?? null,
  }));
  const [activeNav, setActiveNav]     = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const shouldScrollToProducts        = useRef(false);
  const [heroSlide, setHeroSlide]     = useState(0);
  const [heroTimerKey, setHeroTimerKey] = useState(0);
  const [announcement, setAnnouncement] = useState(0);
  const [addedId, setAddedId]         = useState<number | null>(null);
  const [scrolled, setScrolled]       = useState(false);
  const [searchOpen, setSearchOpen]   = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef                     = useRef<HTMLInputElement>(null);
  const heroDragStart                 = useRef<number | null>(null);

  const allProducts = customProducts;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const heroSlides: Slide[] = rawSlides && rawSlides.length > 0
    ? rawSlides.map((s: any) => ({
        img: s.image,
        pos: "50% 50%",
        overlay: "from-primary/15 via-primary/5 to-transparent",
        title: s.title,
        titleHe: s.titleHe,
        subtitle: s.subtitle,
        subtitleHe: s.subtitleHe,
        cta: s.ctaText,
        ctaHe: s.ctaTextHe,
        cat: s.category,
        promoText: s.promoText,
        promoTextHe: s.promoTextHe,
        promoColor: s.promoColor,
        textAlign: s.textAlign,
        titleSize: s.titleSize,
        titleFont: s.titleFont,
        textRows: s.textRows ? (() => { try { return JSON.parse(s.textRows); } catch { return null; } })() : null,
      }))
    : defaultHeroSlides;

  const categories = apiCategories ?? [];
  const catLabel = (name: string) => {
    const c = categories.find(c => c.name === name);
    return (lang === "he" && c?.nameHe) ? c.nameHe : name;
  };
  const categoryLinks = categories.map(c => ({ label: catLabel(c.name), cat: c.name }));
  const navLinks = [{ label: t("all"), cat: "الكل" }, ...categoryLinks];

  // Build a map: category name → first available product image (used as auto-fallback)
  const catFirstImg = (apiProducts ?? []).reduce<Record<string, string>>((acc, p) => {
    if (!acc[p.category] && p.images.length > 0) acc[p.category] = p.images[0]!;
    return acc;
  }, {});

  const categoryCards = categories.map((c, i) => {
    const staticFallback = fallbackCardImages[i % fallbackCardImages.length]!;
    const autoImg = c.image ?? catFirstImg[c.name] ?? staticFallback.img;
    return {
      label: catLabel(c.name),
      sub: c.nameEn ?? "",
      img: autoImg,
      pos: "50% 30%",
      cat: c.name,
    };
  });

  const safeHeroIndex = heroSlides.length > 0 ? heroSlide % heroSlides.length : 0;
  const currentSlide = heroSlides[safeHeroIndex];

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const goToSlide = useCallback((idx: number) => {
    setHeroSlide(idx);
    setHeroTimerKey(k => k + 1);
  }, []);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const t = setInterval(() => setHeroSlide(p => (p + 1) % heroSlides.length), 5000);
    return () => clearInterval(t);
  }, [heroSlides.length, heroTimerKey]);

  useEffect(() => {
    const timer = setInterval(() => setAnnouncement(p => (p + 1) % announcementKeys.length), 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);

  useEffect(() => {
    if (!searchQuery.trim()) return;
    const t = setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const saveCart = (next: CartItem[]) => {
    try { localStorage.setItem("iris_cart", JSON.stringify(next)); } catch {}
    return next;
  };

  const addToCart = useCallback((item: CartItem) => {
    setCart(prev => {
      const key = `${item.id}-${item.selectedSize ?? ""}-${item.selectedColor ?? ""}-${item.selectedType ?? ""}`;
      const exists = prev.find(i => `${i.id}-${i.selectedSize ?? ""}-${i.selectedColor ?? ""}-${i.selectedType ?? ""}` === key);
      const next = exists
        ? prev.map(i => `${i.id}-${i.selectedSize ?? ""}-${i.selectedColor ?? ""}-${i.selectedType ?? ""}` === key ? { ...i, qty: i.qty + 1 } : i)
        : [...prev, item];
      return saveCart(next);
    });
    setAddedId(item.id);
    setTimeout(() => setAddedId(null), 1400);
  }, []);

  const increaseQty = useCallback((key: string) =>
    setCart(p => saveCart(p.map(i => cartLineKey(i) === key ? { ...i, qty: i.qty + 1 } : i))), []);

  const decreaseQty = useCallback((key: string) =>
    setCart(p => {
      const item = p.find(i => cartLineKey(i) === key);
      if (!item) return p;
      const next = item.qty <= 1 ? p.filter(i => cartLineKey(i) !== key) : p.map(i => cartLineKey(i) === key ? { ...i, qty: i.qty - 1 } : i);
      return saveCart(next);
    }), []);

  const deleteItem = useCallback((key: string) =>
    setCart(p => saveCart(p.filter(i => cartLineKey(i) !== key))), []);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const normalizeArabic = (s: string) =>
    s
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, "")   // remove tashkeel + tatweel
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/ة/g, "ه");

  const query = normalizeArabic(searchQuery.trim());
  const displayProducts = query
    ? allProducts.filter(p =>
        normalizeArabic(`${p.name} ${p.nameHe ?? ""} ${p.category} ${p.description ?? ""} ${p.tag ?? ""} ${p.sku ?? ""}`).includes(query))
    : (activeNav === null || activeNav === "الكل" ? allProducts : allProducts.filter(p => p.category === activeNav));

  const scrollToProducts = (cat: string) => {
    if (cat === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    shouldScrollToProducts.current = true;
    setActiveNav(cat);
    setSearchQuery("");
  };

  useEffect(() => {
    if (shouldScrollToProducts.current) {
      shouldScrollToProducts.current = false;
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
    }
    setVisibleCount(12);
  }, [activeNav, searchQuery]);

  return (
    <div dir="rtl" lang={lang} className="min-h-dvh w-full bg-background text-foreground overflow-x-hidden font-sans">

      {/* Nav Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <NavDrawer links={categoryLinks} onClose={() => setMenuOpen(false)} onSelect={scrollToProducts} />
        )}
      </AnimatePresence>

      {/* Product Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <ProductModal
            product={selectedProduct}
            categoryLabel={catLabel(selectedProduct.category)}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={(item) => { addToCart(item); }}
          />
        )}
      </AnimatePresence>

      {/* Admin Panel */}
      <AnimatePresence>
        {adminOpen && (
          <AdminPanel onClose={() => setAdminOpen(false)} />
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <CartDrawer cart={cart} onClose={() => setCartOpen(false)}
            onAdd={increaseQty} onRemove={decreaseQty} onDelete={deleteItem} />
        )}
      </AnimatePresence>

      {/* ── 1. ANNOUNCEMENT BAR — Tots style (light) ── */}
      <div className="w-full bg-background border-b border-border/50 py-2.5 relative overflow-hidden" data-testid="announcement-bar">
        <div className="flex items-center justify-center px-10">
          <button
            onClick={() => setAnnouncement(p => (p - 1 + announcementKeys.length) % announcementKeys.length)}
            className="absolute left-4 text-foreground/35 hover:text-foreground/70 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <AnimatePresence mode="wait">
            <motion.span
              key={announcement}
              initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.25 }}
              className="text-xs md:text-sm text-foreground/70 font-sans tracking-wide text-center"
            >
              {t(announcementKeys[announcement]!)}
            </motion.span>
          </AnimatePresence>
          <button
            onClick={() => setAnnouncement(p => (p + 1) % announcementKeys.length)}
            className="absolute right-4 text-foreground/35 hover:text-foreground/70 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── 2. HEADER — exact Tots layout ─────────── */}
      {/* Visual order (LTR regardless of RTL page): ☰ 🔍 | [LOGO] | 👤 ♡ 🛍 */}
      <header
        className={`sticky top-0 z-50 w-full bg-background/97 backdrop-blur-md border-b border-border/40 transition-shadow duration-300 ${scrolled ? "shadow-sm" : ""}`}
        data-testid="header"
      >
        {/* Force LTR visual layout to match Tots, even on RTL page */}
        <div
          dir="ltr"
          className="max-w-screen-xl mx-auto px-5 md:px-10 relative flex items-center justify-between py-4 md:py-5"
        >
          {/* LEFT: ☰  🔍 */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="hover:opacity-60 transition-opacity"
              data-testid="btn-menu"
              aria-label={t("menuAria")}
            >
              <Menu className="w-6 h-6 text-foreground/80" strokeWidth={1.6} />
            </button>
            <button
              onClick={() => setSearchOpen(p => !p)}
              className="hover:opacity-60 transition-opacity"
              data-testid="btn-search"
            >
              <Search className="w-5 h-5 text-foreground/70" strokeWidth={1.6} />
            </button>
          </div>

          {/* CENTER: Brand — absolutely centered so it's never affected by side icon counts */}
          <button
            onClick={() => { setActiveNav(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center text-center leading-none pointer-events-auto"
          >
            <span
              className={`font-bold text-foreground tracking-tight transition-all duration-300 ${scrolled ? "text-2xl md:text-3xl" : "text-3xl md:text-4xl"}`}
              style={{ fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif", fontStyle: "italic" }}
            >
              Iris Kids Boutique
            </span>
            <span className="text-[11px] text-foreground/45 tracking-[0.18em] mt-0.5 text-center w-full"
              style={{ fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif", fontStyle: "italic", fontWeight: 400 }}
            >
              chic clothes for little ones
            </span>
          </button>

          {/* Col 3 — RIGHT: 👤  ♡  🛍 */}
          <div className="flex items-center gap-3 justify-end">
            <button className="hover:opacity-60 transition-opacity" data-testid="btn-user">
              <User className="w-5 h-5 text-foreground/70" strokeWidth={1.6} />
            </button>
            <button className="hover:opacity-60 transition-opacity" data-testid="btn-wishlist">
              <svg className="w-5 h-5 text-foreground/70" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
              </svg>
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative hover:opacity-60 transition-opacity"
              data-testid="btn-cart"
            >
              <ShoppingBag className="w-5 h-5 text-foreground/70" strokeWidth={1.6} />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center"
                    data-testid="cart-badge"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Search bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="border-t border-border/40 overflow-hidden"
            >
              <div className="max-w-xl mx-auto px-4 py-3 flex items-center gap-3" dir="rtl">
                <Search className="w-4 h-4 text-foreground/40 shrink-0" />
                <input
                  ref={searchRef} type="text" placeholder={t("searchPlaceholder")}
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/30"
                  data-testid="input-search"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")}><X className="w-4 h-4 text-foreground/40" /></button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── 3. HERO CAROUSEL ────────────────────── */}
      <section
        className="relative w-full h-[62vh] md:h-[80vh] overflow-hidden group select-none"
        style={{ touchAction: "pan-y" }}
        data-testid="hero"
        onTouchStart={e => { heroDragStart.current = e.touches[0]!.clientX; }}
        onTouchEnd={e => {
          if (heroDragStart.current === null) return;
          const dx = e.changedTouches[0]!.clientX - heroDragStart.current;
          if (Math.abs(dx) > 48) {
            goToSlide(dx < 0
              ? (safeHeroIndex + 1) % heroSlides.length
              : (safeHeroIndex - 1 + heroSlides.length) % heroSlides.length
            );
          }
          heroDragStart.current = null;
        }}
        onPointerDown={e => { if (e.pointerType !== "touch") heroDragStart.current = e.clientX; }}
        onPointerUp={e => {
          if (e.pointerType === "touch" || heroDragStart.current === null) return;
          const dx = e.clientX - heroDragStart.current;
          if (Math.abs(dx) > 48) {
            goToSlide(dx < 0
              ? (safeHeroIndex + 1) % heroSlides.length
              : (safeHeroIndex - 1 + heroSlides.length) % heroSlides.length
            );
          }
          heroDragStart.current = null;
        }}
        onPointerLeave={e => { if (e.pointerType !== "touch") heroDragStart.current = null; }}
      >
        {currentSlide && <AnimatePresence mode="sync">
          <motion.div
            key={`${apiSlides ? "api" : "def"}-${safeHeroIndex}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            {/* Photo — object-fit cover for uniform crop regardless of source ratio */}
            <img
              src={currentSlide.img}
              alt={loc(lang, currentSlide.title, currentSlide.titleHe) ?? currentSlide.title}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ objectPosition: currentSlide.pos }}
              draggable={false}
              fetchPriority="high"
            />

            {/* Side gradient overlay (navy) — very subtle, right side only */}
            <div className="absolute inset-y-0 right-0 w-2/3 bg-gradient-to-l from-black/30 via-black/8 to-transparent" />

            {/* Bottom text-contrast gradient — only bottom half where text sits */}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 via-black/8 to-transparent" />

            {/* Text block — full width bottom anchor so per-row alignment works freely */}
            <div className="absolute bottom-0 inset-x-0 px-8 md:px-14 pb-14 md:pb-20">
              {/* Label + gold underline — always right-aligned */}
              <motion.div
                initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
                className="mb-3 inline-flex flex-col items-end gap-1"
              >
                <p className="text-white/65 text-[9px] md:text-[11px] uppercase tracking-[0.35em] font-sans drop-shadow">
                  Iris Kids Boutique
                </p>
                <span className="block h-px w-full opacity-80" style={{ backgroundColor: "hsl(38 52% 60%)" }} />
              </motion.div>

              {/* Text rows (flexible) — OR fallback to old title/subtitle */}
              {currentSlide.textRows && currentSlide.textRows.length > 0
                ? currentSlide.textRows.map((row, ri) => {
                    const txt = loc(lang, row.text, row.textHe);
                    if (!txt) return null;
                    const alignCls = row.align === "center" ? "text-center" : row.align === "left" ? "text-left" : "text-right";
                    const sizeCls = row.size === "xs" ? "text-sm md:text-base" : row.size === "sm" ? "text-2xl md:text-3xl" : row.size === "lg" ? "text-5xl md:text-7xl" : row.size === "xl" ? "text-6xl md:text-8xl" : "text-4xl md:text-6xl";
                    const weightCls = row.size === "xs" ? "font-medium" : "font-bold";
                    const leadingCls = (row.size === "lg" || row.size === "xl") ? "leading-none" : row.size === "xs" ? "leading-relaxed" : "leading-tight";
                    const ff = row.font === "tajawal" ? "'Tajawal',sans-serif" : row.font === "cairo" ? "'Cairo',sans-serif" : row.font === "lemonada" ? "'Lemonada',cursive" : row.font === "noto" ? "'Noto Naskh Arabic',serif" : "var(--app-font-arabic-display)";
                    return (
                      <motion.div key={ri} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + ri * 0.1 }} className={`w-full block ${alignCls}`}>
                        <span className={`${weightCls} text-white ${leadingCls} drop-shadow-md ${sizeCls}`} style={{ fontFamily: ff, textWrap: "balance" as React.CSSProperties["textWrap"] }}>
                          {txt}
                        </span>
                      </motion.div>
                    );
                  })
                : <>
                    <motion.h1
                      initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}
                      className={`font-bold text-white leading-[1.1] mb-2 drop-shadow-md w-full text-right ${
                        currentSlide.titleSize === "sm" ? "text-3xl md:text-4xl lg:text-5xl"
                        : currentSlide.titleSize === "lg" ? "text-6xl md:text-8xl lg:text-9xl"
                        : currentSlide.titleSize === "xl" ? "text-7xl md:text-9xl"
                        : "text-5xl md:text-7xl lg:text-8xl"
                      }`}
                      style={{
                        fontFamily: currentSlide.titleFont === "tajawal" ? "'Tajawal',sans-serif" : currentSlide.titleFont === "cairo" ? "'Cairo',sans-serif" : currentSlide.titleFont === "lemonada" ? "'Lemonada',cursive" : currentSlide.titleFont === "noto" ? "'Noto Naskh Arabic',serif" : "var(--app-font-arabic-display)",
                        textWrap: "balance" as React.CSSProperties["textWrap"],
                      }}
                    >
                      {loc(lang, currentSlide.title, currentSlide.titleHe)}
                    </motion.h1>
                    {loc(lang, currentSlide.subtitle, currentSlide.subtitleHe) && (
                      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.52 }} className="text-white text-xs md:text-sm font-medium mb-4 font-sans leading-loose drop-shadow tracking-wide text-right">
                        {loc(lang, currentSlide.subtitle, currentSlide.subtitleHe)}
                      </motion.p>
                    )}
                  </>
              }

              {/* Badge — below text rows, not beside label */}
              {loc(lang, currentSlide.promoText, currentSlide.promoTextHe) && (
                <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="block mt-2 mb-3 text-right">
                  <span
                    className="inline-block px-4 py-1.5 rounded-full text-white font-bold text-sm md:text-base shadow-lg animate-pulse"
                    style={{ backgroundColor: currentSlide.promoColor || "#dc2626" }}
                    data-testid="hero-promo-badge"
                  >
                    {loc(lang, currentSlide.promoText, currentSlide.promoTextHe)}
                  </span>
                </motion.div>
              )}

              {/* CTA */}
              {currentSlide.cat && (
                <button
                  type="button"
                  onClick={() => scrollToProducts(currentSlide.cat!)}
                  className="text-white px-8 py-3 rounded-full font-semibold text-sm md:text-base shadow-lg backdrop-blur-sm active:opacity-75 transition-opacity"
                  style={{ border: "1.5px solid hsl(38 52% 60%)", color: "hsl(38 72% 85%)" }}
                  data-testid={`hero-cta-${safeHeroIndex}`}
                >
                  {loc(lang, currentSlide.cta, currentSlide.ctaHe) || t("shopNow")}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>}

        {/* Arrows — only when slides exist */}
        {heroSlides.length > 1 && <>
          <button
            onClick={() => goToSlide((safeHeroIndex - 1 + heroSlides.length) % heroSlides.length)}
            className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-white"
            data-testid="btn-hero-prev"
          >
            <ChevronRight className="w-5 h-5 text-primary" />
          </button>
          <button
            onClick={() => goToSlide((safeHeroIndex + 1) % heroSlides.length)}
            className="absolute left-3 md:left-5 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-white"
            data-testid="btn-hero-next"
          >
            <ChevronLeft className="w-5 h-5 text-primary" />
          </button>
        </>}

        {/* Dots — visible round indicators */}
        {heroSlides.length > 0 && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2.5">
            {heroSlides.map((_, i) => (
              <button
                key={i}
                onClick={() => goToSlide(i)}
                aria-label={`${t("slideAria")} ${i + 1}`}
                className={`rounded-full transition-all duration-400 ${
                  safeHeroIndex === i
                    ? "w-3 h-3 bg-white shadow"
                    : "w-2.5 h-2.5 bg-white/40 border border-white/50 hover:bg-white/65"
                }`}
                data-testid={`hero-dot-${i}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── 4. CATEGORY CARDS ───────────────────── */}
      <section className="py-14 px-4 md:px-8 max-w-screen-xl mx-auto">
        <div className="text-center mb-10">
          <GoldOrnament />
          <h2 className="font-serif text-2xl md:text-3xl text-primary font-semibold mt-3">{t("collections")}</h2>
          <p className="text-foreground/50 text-sm mt-1 font-sans tracking-widest">OUR COLLECTIONS</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {categoryCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.08 }}
              className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-md"
              style={{ pointerEvents: "none" }}
            >
              <button
                type="button"
                onClick={() => scrollToProducts(card.cat)}
                className="absolute inset-0 w-full h-full active:opacity-75 transition-opacity"
                style={{ pointerEvents: "auto" }}
                data-testid={`cat-card-${i}`}
              >
                {/* Full-bleed cover photo */}
                <img
                  src={card.img}
                  alt={card.label}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ objectPosition: card.pos }}
                  draggable={false}
                />
                {/* Rich bottom gradient for text legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                {/* Text block — bottom right, RTL */}
                <div className="absolute bottom-0 inset-x-0 px-3 py-4 text-right">
                  {card.sub && (
                    <div className="inline-flex flex-col items-end mb-1.5">
                      <p className="text-white/65 text-[9px] uppercase tracking-[0.28em] font-sans leading-none">
                        {card.sub}
                      </p>
                      <span className="block h-px w-full mt-1 opacity-80" style={{ backgroundColor: "hsl(38 52% 60%)" }} />
                    </div>
                  )}
                  <p
                    className={`text-white font-bold leading-snug drop-shadow-md ${card.label.length > 12 ? "text-lg md:text-xl" : "text-xl md:text-2xl"}`}
                    style={{ fontFamily: "var(--app-font-arabic-display)", textWrap: "balance" as React.CSSProperties["textWrap"] }}
                  >
                    {card.label}
                  </p>
                </div>
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── 5. PRODUCT GRID + SIDEBAR ───────────── */}
      {(activeNav !== null || !!searchQuery) && <section id="products" className="py-10 px-4 md:px-8 max-w-screen-xl mx-auto">

        {/* Section heading */}
        <div className="flex items-end justify-between mb-8">
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <h2 className="font-serif text-2xl md:text-3xl text-primary font-semibold">
              {searchQuery ? t("searchResults") : (activeNav === "الكل" || activeNav === null) ? t("allProducts") : catLabel(activeNav)}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <div className="h-0.5 w-12 bg-secondary/60 rounded-full" />
              <span className="text-xs text-foreground/40 font-sans">{isProductsPending ? "…" : isProductsError ? "—" : `${displayProducts.length} ${t("productCount")}`}</span>
            </div>
          </motion.div>
          {activeNav !== null && activeNav !== "الكل" && (
            <button onClick={() => setActiveNav("الكل")} className="text-xs text-secondary hover:text-secondary/80 font-medium underline underline-offset-2">
              {t("showAll")}
            </button>
          )}
        </div>

        {/* Sidebar + Grid layout */}
        <div className="flex gap-6 md:gap-8 items-start">

          {/* ── SIDEBAR (right, RTL) ── */}
          <aside className="hidden md:flex flex-col gap-1 w-[200px] shrink-0 sticky top-[130px] bg-card border border-border/50 rounded-2xl p-4 shadow-sm" data-testid="sidebar">
            <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/35 font-sans mb-3 px-1">{t("sections")}</p>
            {navLinks.map(link => {
              const count = link.cat === "الكل"
                ? allProducts.length
                : allProducts.filter(p => p.category === link.cat).length;
              return (
                <button
                  key={link.cat}
                  onClick={() => { setActiveNav(link.cat); setSearchQuery(""); }}
                  className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-sm text-right transition-all ${
                    activeNav === link.cat
                      ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                      : "text-foreground/65 hover:bg-muted hover:text-primary font-medium"
                  }`}
                  data-testid={`sidebar-cat-${link.cat}`}
                >
                  <span>{link.label}</span>
                  <span className={`text-[11px] font-bold tabular-nums ${activeNav === link.cat ? "text-primary-foreground/60" : "text-foreground/30"}`}>
                    {count}
                  </span>
                </button>
              );
            })}

            <div className="mt-4 pt-4 border-t border-border/40">
              <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/35 font-sans mb-3 px-1">{t("contactUs")}</p>
              <a
                href={WA_BASE} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-[#25D366]/10 text-[#1a9e4a] border border-[#25D366]/25 hover:bg-[#25D366]/20 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors"
              >
                <FaWhatsapp className="w-4 h-4" />
                {t("orderNow")}
              </a>
            </div>
          </aside>

          {/* ── PRODUCT GRID ── */}
          <div className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeNav + searchQuery}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3 md:gap-5"
          >
            {isProductsError && !rawProducts ? (
              <div className="col-span-full flex flex-col items-center gap-4 py-20 text-foreground/50" data-testid="products-error">
                <span className="text-sm">{t("loadError")}</span>
                <button
                  onClick={() => refetchProducts()}
                  className="py-2.5 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
                  data-testid="btn-retry-products"
                >
                  {t("retry")}
                </button>
              </div>
            ) : displayProducts.length === 0 ? (
              <div className="col-span-full text-center py-20 text-foreground/30">{t("noResults")}</div>
            ) : (
              displayProducts.slice(0, visibleCount).map((prod, idx) => {
                const inCart   = cart.find(i => i.id === prod.id);
                const justAdded = addedId === prod.id;

                return (
                  <motion.div
                    key={prod.id}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                    
                    className="bg-card rounded-2xl overflow-hidden border border-border/40 shadow-sm cursor-pointer"
                    data-testid={`product-${prod.id}`}
                    onClick={() => setSelectedProduct(prod)}
                  >
                    {/* Product photo */}
                    <div className="relative w-full aspect-[3/4] overflow-hidden">
                      {/* Logo placeholder — sits at z-0, always visible until product photo covers it */}
                      <div className="absolute inset-0 z-0 flex items-center justify-center bg-muted/30">
                        <img src={logoImg} alt="" className="w-16 h-16 object-contain opacity-20" aria-hidden="true" />
                      </div>
                      {(prod.cardImage ?? prod.images?.[0]) && (
                        <img
                          src={prod.cardImage ?? prod.images![0]}
                          alt={productName(prod, lang)}
                          className="absolute inset-0 z-10 w-full h-full object-cover"
                          style={{ objectPosition: prod.imagePosition ?? "50% 50%" }}
                          onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                        />
                      )}
                      {prod.discountPercent ? (
                        <span
                          className="absolute top-2.5 right-2.5 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md"
                          style={{ backgroundColor: prod.discountColor || "#dc2626" }}
                          data-testid={`discount-badge-${prod.id}`}
                        >
                          {t("discount")} {prod.discountPercent}%
                        </span>
                      ) : prod.tag ? (
                        <span className="absolute top-2.5 right-2.5 bg-primary text-primary-foreground text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                          {prod.tag}
                        </span>
                      ) : null}
                      {inCart && (
                        <span className="absolute top-2.5 left-2.5 bg-[#25D366] text-white text-[11px] font-bold w-6 h-6 rounded-full flex items-center justify-center shadow-sm">
                          {inCart.qty}
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-3 space-y-2.5 text-center">
                      <div>
                        {/* unicode-bidi:isolate + dir=rtl prevents mixed Arabic/English names from reordering */}
                        <h3
                          className="font-serif text-sm md:text-[15px] font-semibold text-primary leading-snug"
                          dir="rtl"
                          style={{ unicodeBidi: "isolate" }}
                        >{productName(prod, lang)}</h3>
                        {prod.discountPercent ? (
                          <div className="flex items-center justify-center gap-2 mt-1">
                            <span
                              className="font-bold text-lg md:text-xl font-sans shrink-0 whitespace-nowrap"
                              dir="ltr"
                              style={{ color: prod.discountColor || "#dc2626" }}
                            >₪{effectivePrice(prod)}</span>
                            <span
                              className="line-through text-foreground/35 text-sm font-sans shrink-0 whitespace-nowrap"
                              dir="ltr"
                            >₪{prod.price}</span>
                          </div>
                        ) : (
                          <p className="text-foreground/80 text-base md:text-lg font-sans mt-1 font-bold whitespace-nowrap" dir="ltr">₪{prod.price}</p>
                        )}
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); setSelectedProduct(prod); }}
                        dir="rtl"
                        className={`w-full py-2.5 rounded-xl text-xs md:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          justAdded
                            ? "bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/30"
                            : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95"
                        }`}
                        data-testid={`add-to-cart-${prod.id}`}
                      >
                        {/* RTL: text first in JSX → appears on right; icon second → appears on left */}
                        {justAdded ? t("added") : (<>{t("addToCart")}<Plus className="w-3.5 h-3.5" /></>)}
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>

        {/* ── Load More ── */}
        {visibleCount < displayProducts.length && (
          <div className="flex justify-center mt-6">
            <button
              onClick={() => setVisibleCount(v => v + 12)}
              className="px-8 py-3 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 active:scale-95 transition-all shadow-sm"
            >
              {lang === "ar" ? "عرض المزيد" : "הצג עוד"}
            </button>
          </div>
        )}
          </div> {/* end product grid div */}
        </div> {/* end flex sidebar+grid */}
      </section>}

      {/* ── 6. WHATSAPP CTA ─────────────────────── */}
      <section className="my-10 mx-4 md:mx-8 max-w-screen-xl lg:mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="relative rounded-3xl overflow-hidden"
        >
          {/* Background from real product photo */}
          <div className="absolute inset-0" style={{ backgroundImage: `url(${pastelProductsImg})`, backgroundSize: "cover", backgroundPosition: "50% 10%" }} />
          <div className="absolute inset-0 bg-primary/80 backdrop-blur-sm" />
          <div className="relative text-center px-6 py-16 space-y-5">
            <div className="flex justify-center mb-4">
              <img src={logoImg} alt="Iris Kids Boutique" className="w-16 h-16 rounded-full border-2 border-white/30" />
            </div>
            <h2 className="font-serif text-3xl md:text-4xl text-white font-semibold">{t("contactTitle")}</h2>
            <p className="text-white/75 text-base md:text-lg font-sans max-w-md mx-auto leading-relaxed">
              {t("contactSub")}
            </p>
            <motion.a
              href={WA_BASE} target="_blank" rel="noopener noreferrer"
              animate={{ boxShadow: ["0 0 0 0 rgba(37,211,102,0.5)", "0 0 0 18px rgba(37,211,102,0)"] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-flex items-center gap-3 bg-[#25D366] text-white px-10 py-4 rounded-full font-bold text-lg hover:bg-[#1db954] active:scale-95 active:opacity-80 transition-all shadow-xl"
              data-testid="btn-wa-cta"
            >
              <FaWhatsapp className="w-6 h-6" />
              {t("waOrderNow")}
            </motion.a>
          </div>
        </motion.div>
      </section>

      {/* ── 7. FOOTER ───────────────────────────── */}
      <footer className="border-t border-secondary/20 bg-primary text-primary-foreground mt-4 py-12 px-6">
        <div className="max-w-screen-xl mx-auto flex flex-col items-center gap-6 text-center">
          <img src={logoImg} alt="Iris Kids Boutique" className="w-20 h-20 rounded-full opacity-90" />
          <div>
            <p className="font-serif text-lg font-semibold text-primary-foreground">Iris Kids Boutique</p>
            <p className="text-primary-foreground/50 text-xs tracking-widest mt-0.5">CHIC CLOTHES FOR LITTLE ONES</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-6 text-sm text-primary-foreground/60">
            <a href="https://www.instagram.com/iris_kids_boutique?igsh=eXB0OGl4cGszeXp3" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-primary-foreground transition-colors" data-testid="link-instagram">
              <FaInstagram className="w-4 h-4" />
              @iris_kids_boutique
            </a>
            <span className="hidden sm:inline">·</span>
            <a href="https://www.tiktok.com/@iris_kids_boutiqu" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-primary-foreground transition-colors" data-testid="link-tiktok">
              <FaTiktok className="w-4 h-4" />
              @iris_kids_boutiqu
            </a>
            <span className="hidden sm:inline">·</span>
            <a href="https://www.facebook.com/share/18mUz39bMf/" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-primary-foreground transition-colors" data-testid="link-facebook">
              <FaFacebook className="w-4 h-4" />
              Iris Kids Boutique
            </a>
          </div>
          <p className="text-xs text-primary-foreground/30 mt-2">
            © {new Date().getFullYear()} Iris Kids Boutique. All rights reserved.
          </p>
          {/* Admin link — subtle */}
          <button
            onClick={() => setAdminOpen(true)}
            className="flex items-center gap-1.5 text-primary-foreground/20 hover:text-primary-foreground/50 transition-colors text-xs mt-2"
            data-testid="btn-admin"
          >
            <Settings className="w-3.5 h-3.5" />
            {t("manageProducts")}
          </button>
        </div>
      </footer>

      {/* ── FLOATING CART ───────────────────────── */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && (
          <motion.button
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            onClick={() => setCartOpen(true)}
            className="fixed bottom-5 left-5 z-50 flex items-center gap-2.5 bg-primary text-primary-foreground px-5 py-3.5 rounded-full shadow-xl font-semibold text-sm hover:bg-primary/90 active:scale-95 active:opacity-80 transition-all border border-secondary/20"
            data-testid="btn-floating-cart"
          >
            <ShoppingBag className="w-4 h-4" />
            {t("cart")} ({cartCount}) — ₪{cart.reduce((s, i) => s + effectivePrice(i) * i.qty, 0)}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
