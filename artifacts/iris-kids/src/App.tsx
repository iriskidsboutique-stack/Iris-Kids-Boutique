import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  X,
  ChevronRight,
  ChevronLeft,
  Instagram,
  Baby,
  Shirt,
  Star,
  Gift,
  Heart,
  Sparkles,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

/* ─── constants ─────────────────────────────────────────── */
const WA_NUMBER = "972501234567";
const WA_BASE = `https://wa.me/${WA_NUMBER}`;

/* ─── types ─────────────────────────────────────────────── */
type Product = {
  id: number;
  name: string;
  price: number;
  tag?: string;
  icon: React.ElementType;
  gradient: string;
  category: string;
};

type CartItem = Product & { qty: number };

/* ─── data ───────────────────────────────────────────────── */
const announcements = [
  "🚚 توصيل مجاني لجميع المناطق عند الطلب عبر واتساب",
  "🌸 تشكيلة عيد الأضحى 2026 متاحة الآن",
  "✨ أطقم المواليد — جودة فاخرة، أسعار مميزة",
];

const navLinks = [
  { label: "الرئيسية", cat: "الكل" },
  { label: "تشكيلة جديدة", cat: "تشكيلة جديدة" },
  { label: "مواليد", cat: "أطقم للمواليد" },
  { label: "أشهر – سنة", cat: "من أشهر حتى سنة" },
  { label: "فساتين", cat: "فساتين مميزة" },
  { label: "عيد الأضحى", cat: "عيد الأضحى 2026" },
];

const heroSlides = [
  {
    gradient: "from-[#f2ddd6] via-[#ecddd8] to-[#e8d5ce]",
    overlay: "from-black/5 to-black/20",
    title: "أطقم المواليد",
    subtitle: "أناقة من اليوم الأول",
    cta: "اكتشفي التشكيلة",
    cat: "أطقم للمواليد",
  },
  {
    gradient: "from-[#d8e8d6] via-[#cee0cc] to-[#c4d8c2]",
    overlay: "from-black/5 to-black/20",
    title: "عيد الأضحى 2026",
    subtitle: "أطقم احتفالية فاخرة لطفلك",
    cta: "تسوقي الآن",
    cat: "عيد الأضحى 2026",
  },
  {
    gradient: "from-[#dfd8ec] via-[#d8d0e8] to-[#ccc4e0]",
    overlay: "from-black/5 to-black/20",
    title: "فساتين مميزة",
    subtitle: "دانتيل وكشكش لإطلالة ملكية",
    cta: "اطلبي الآن",
    cat: "فساتين مميزة",
  },
];

const categoryCards = [
  {
    label: "تشكيلة جديدة",
    sublabel: "New Collection",
    gradient: "from-[#e8d0c8] via-[#ddc4bc] to-[#cca898]",
    cat: "تشكيلة جديدة",
    icon: Sparkles,
  },
  {
    label: "مواليد",
    sublabel: "Newborn",
    gradient: "from-[#d8e4d0] via-[#ccdcc4] to-[#b8ccb0]",
    cat: "أطقم للمواليد",
    icon: Baby,
  },
  {
    label: "بنات",
    sublabel: "Baby Girls",
    gradient: "from-[#e8d8ec] via-[#dccce4] to-[#c8b4d8]",
    cat: "فساتين مميزة",
    icon: Star,
  },
  {
    label: "عيد الأضحى",
    sublabel: "Eid Collection",
    gradient: "from-[#e4dcc8] via-[#dcd0b8] to-[#c8bca0]",
    cat: "عيد الأضحى 2026",
    icon: Gift,
  },
];

const products: Product[] = [
  { id: 1, name: "طقم مولود كامل", price: 89, tag: "الأكثر مبيعاً", icon: Baby, gradient: "from-[#fce7ef] to-[#fff0f5]", category: "أطقم للمواليد" },
  { id: 2, name: "فستان دانتيل ورود", price: 120, tag: "جديد", icon: Star, gradient: "from-[#e8dff5] to-[#f5f0ff]", category: "فساتين مميزة" },
  { id: 3, name: "طقم صيفي 3-6 أشهر", price: 75, icon: Shirt, gradient: "from-[#d4ead9] to-[#eef7f0]", category: "من أشهر حتى سنة" },
  { id: 4, name: "بدلة عيد الأضحى", price: 150, tag: "عيد", icon: Gift, gradient: "from-[#fff3e0] to-[#fff9f0]", category: "عيد الأضحى 2026" },
  { id: 5, name: "طقم نيوبورن وردي", price: 65, icon: Baby, gradient: "from-[#fce7ef] to-[#fdf0f4]", category: "أطقم للمواليد" },
  { id: 6, name: "فستان كريم مميز", price: 135, tag: "جديد", icon: Star, gradient: "from-[#fdf6ec] to-[#fffaf4]", category: "فساتين مميزة" },
  { id: 7, name: "طقم قميص وسروال", price: 95, icon: Shirt, gradient: "from-[#d4ead9] to-[#f0f9f2]", category: "من أشهر حتى سنة" },
  { id: 8, name: "بدلة احتفالية عيد", price: 165, tag: "عيد", icon: Gift, gradient: "from-[#e8dff5] to-[#f8f4ff]", category: "عيد الأضحى 2026" },
  { id: 9, name: "رومبر قطن ناعم", price: 55, icon: Baby, gradient: "from-[#fce7ef] to-[#fdf8fb]", category: "أطقم للمواليد" },
  { id: 10, name: "فستان مطرز بالورود", price: 145, tag: "جديد", icon: Heart, gradient: "from-[#e8dff5] to-[#f3ecfd]", category: "فساتين مميزة" },
  { id: 11, name: "بيجامة أشهر", price: 60, icon: Shirt, gradient: "from-[#d4ead9] to-[#ebf7ec]", category: "من أشهر حتى سنة" },
  { id: 12, name: "طقم عيد ذهبي", price: 175, tag: "عيد", icon: Gift, gradient: "from-[#fdf6e0] to-[#fffcf0]", category: "عيد الأضحى 2026" },
];

/* ─── helpers ────────────────────────────────────────────── */
function buildWAMessage(cart: CartItem[]) {
  const lines = cart.map((i) => `• ${i.name} × ${i.qty} — ₪${i.price * i.qty}`);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const msg = [
    "مرحباً إيريس كيدز 👋",
    "أريد طلب المنتجات التالية:",
    "",
    ...lines,
    "",
    `المجموع: ₪${total}`,
    "",
    "أرجو التواصل لتأكيد الطلب 🌸",
  ].join("\n");
  return `${WA_BASE}?text=${encodeURIComponent(msg)}`;
}

/* ─── cart drawer ────────────────────────────────────────── */
function CartDrawer({
  cart, onClose, onAdd, onRemove, onDelete,
}: {
  cart: CartItem[];
  onClose: () => void;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const count = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="fixed inset-0 z-[200] flex">
      {/* backdrop */}
      <motion.div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      {/* panel — right side (RTL start) */}
      <motion.div
        className="absolute right-0 top-0 h-full w-full max-w-[420px] bg-background flex flex-col shadow-2xl"
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 260 }}
        data-testid="cart-drawer"
      >
        {/* header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border/50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary" />
            <h2 className="font-serif text-xl font-semibold text-primary">سلة التسوق</h2>
            {count > 0 && (
              <span className="bg-primary text-primary-foreground text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {count}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
            data-testid="btn-close-cart"
          >
            <X className="w-5 h-5 text-foreground/50" />
          </button>
        </div>

        {/* items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full pb-20 gap-4">
              <ShoppingBag className="w-16 h-16 text-border" strokeWidth={0.8} />
              <p className="text-foreground/40 text-lg font-sans">السلة فارغة</p>
              <button onClick={onClose} className="text-sm text-primary underline underline-offset-2">
                تصفحي المنتجات
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 p-3 bg-card rounded-2xl border border-border/30"
                data-testid={`cart-item-${item.id}`}
              >
                {/* thumb */}
                <div className={`w-20 h-20 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center shrink-0`}>
                  <item.icon className="w-8 h-8 text-primary/30" strokeWidth={1} />
                </div>
                {/* details */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div>
                    <p className="font-serif text-sm font-medium text-primary leading-snug">{item.name}</p>
                    <p className="text-xs text-foreground/50 mt-0.5">₪{item.price} / قطعة</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => onRemove(item.id)} className="w-6 h-6 rounded-full bg-muted hover:bg-secondary/40 flex items-center justify-center" data-testid={`qty-minus-${item.id}`}>
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-semibold w-5 text-center">{item.qty}</span>
                    <button onClick={() => onAdd(item.id)} className="w-6 h-6 rounded-full bg-muted hover:bg-secondary/40 flex items-center justify-center" data-testid={`qty-plus-${item.id}`}>
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {/* price + delete */}
                <div className="flex flex-col items-end justify-between shrink-0">
                  <button onClick={() => onDelete(item.id)} className="text-foreground/25 hover:text-red-400 transition-colors" data-testid={`delete-${item.id}`}>
                    <X className="w-4 h-4" />
                  </button>
                  <p className="font-bold text-primary text-sm">₪{item.price * item.qty}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* footer */}
        {cart.length > 0 && (
          <div className="px-6 pb-6 pt-4 border-t border-border/50 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-foreground/60 font-sans">المجموع الكلي</span>
              <span className="font-serif text-2xl font-bold text-primary">₪{total}</span>
            </div>
            <a
              href={buildWAMessage(cart)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#20c45e] transition-colors shadow-md"
              data-testid="btn-send-order"
            >
              <FaWhatsapp className="w-6 h-6" />
              أرسلي الطلب على واتساب
            </a>
            <p className="text-center text-xs text-foreground/35">سيتم فتح واتساب مع تفاصيل طلبك</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ─── main ───────────────────────────────────────────────── */
export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("الكل");
  const [heroSlide, setHeroSlide] = useState(0);
  const [announcement, setAnnouncement] = useState(0);
  const [addedId, setAddedId] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setHeroSlide((p) => (p + 1) % heroSlides.length), 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setAnnouncement((p) => (p + 1) % announcements.length), 3500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === product.id);
      if (exists) return prev.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1300);
  }, []);

  const increaseQty = useCallback((id: number) => setCart((p) => p.map((i) => i.id === id ? { ...i, qty: i.qty + 1 } : i)), []);
  const decreaseQty = useCallback((id: number) => setCart((p) => {
    const item = p.find((i) => i.id === id);
    if (!item) return p;
    if (item.qty <= 1) return p.filter((i) => i.id !== id);
    return p.map((i) => i.id === id ? { ...i, qty: i.qty - 1 } : i);
  }), []);
  const deleteItem = useCallback((id: number) => setCart((p) => p.filter((i) => i.id !== id)), []);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const filteredProducts = activeNav === "الكل"
    ? products
    : products.filter((p) => p.category === activeNav);

  const searchedProducts = searchQuery.trim()
    ? products.filter((p) => p.name.includes(searchQuery.trim()))
    : filteredProducts;

  const displayProducts = searchQuery.trim() ? searchedProducts : filteredProducts;

  return (
    <div dir="rtl" lang="ar" className="min-h-dvh w-full bg-background text-foreground overflow-x-hidden font-sans">

      {/* Cart drawer */}
      <AnimatePresence>
        {cartOpen && (
          <CartDrawer
            cart={cart}
            onClose={() => setCartOpen(false)}
            onAdd={increaseQty}
            onRemove={decreaseQty}
            onDelete={deleteItem}
          />
        )}
      </AnimatePresence>

      {/* ── 1. ANNOUNCEMENT BAR ─────────────────────────── */}
      <div className="w-full bg-primary text-primary-foreground text-xs md:text-sm py-2.5 relative overflow-hidden" data-testid="announcement-bar">
        <div className="flex items-center justify-center gap-4 px-10">
          <button onClick={() => setAnnouncement((p) => (p - 1 + announcements.length) % announcements.length)} className="absolute right-3 opacity-60 hover:opacity-100">
            <ChevronRight className="w-4 h-4" />
          </button>
          <AnimatePresence mode="wait">
            <motion.span
              key={announcement}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="text-center font-medium tracking-wide"
            >
              {announcements[announcement]}
            </motion.span>
          </AnimatePresence>
          <button onClick={() => setAnnouncement((p) => (p + 1) % announcements.length)} className="absolute left-3 opacity-60 hover:opacity-100">
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── 2. HEADER ───────────────────────────────────── */}
      <header
        className={`sticky top-0 z-50 w-full bg-background/96 backdrop-blur-md transition-shadow duration-300 ${scrolled ? "shadow-md" : "shadow-none"}`}
        data-testid="header"
      >
        {/* Main header row: [nav links] [centered logo] [icons] */}
        <div className="max-w-screen-xl mx-auto px-4 md:px-8 grid grid-cols-[1fr_auto_1fr] items-center py-4 gap-4">

          {/* Right: Nav links (RTL = right side = start) */}
          <nav className="hidden md:flex items-center gap-1 justify-end flex-wrap">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => {
                  setActiveNav(link.cat);
                  document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors whitespace-nowrap ${
                  activeNav === link.cat
                    ? "text-primary font-semibold"
                    : "text-foreground/60 hover:text-primary"
                }`}
                data-testid={`nav-${link.cat}`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Center: Logo */}
          <div className="flex flex-col items-center select-none">
            <span className="font-serif text-2xl md:text-3xl font-bold text-primary leading-tight tracking-wide whitespace-nowrap">
              Iris Kids
            </span>
            <span className="font-serif text-xs md:text-sm text-primary/50 tracking-[0.2em] uppercase mt-0.5">
              Boutique
            </span>
          </div>

          {/* Left: Icons */}
          <div className="flex items-center gap-2 justify-start">
            {/* Search */}
            <button
              onClick={() => setSearchOpen((p) => !p)}
              className="w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
              data-testid="btn-search"
            >
              <Search className="w-5 h-5 text-foreground/60" />
            </button>

            {/* Cart */}
            <button
              onClick={() => setCartOpen(true)}
              className="relative w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
              data-testid="btn-cart"
            >
              <ShoppingBag className="w-5 h-5 text-foreground/70" />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-0.5 -left-0.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center"
                    data-testid="cart-badge"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* WhatsApp — visible on mobile where nav is hidden */}
            <a
              href={WA_BASE}
              target="_blank"
              rel="noopener noreferrer"
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-full bg-secondary text-secondary-foreground"
              data-testid="btn-wa-mobile"
            >
              <FaWhatsapp className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Search bar (collapsible) */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-border/40 overflow-hidden"
            >
              <div className="max-w-xl mx-auto px-4 py-3 flex items-center gap-3">
                <Search className="w-4 h-4 text-foreground/40 shrink-0" />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="ابحثي عن منتج..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/30 text-foreground"
                  data-testid="input-search"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")}>
                    <X className="w-4 h-4 text-foreground/40" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile nav scrollable */}
        <div className="md:hidden border-t border-border/30 overflow-x-auto flex gap-2 px-4 py-2.5 scrollbar-hide">
          {navLinks.map((link) => (
            <button
              key={link.label}
              onClick={() => {
                setActiveNav(link.cat);
                document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                activeNav === link.cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-primary border border-border/40"
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>
      </header>

      {/* ── 3. HERO CAROUSEL ────────────────────────────── */}
      <section className="relative w-full h-[55vh] md:h-[80vh] overflow-hidden group" data-testid="hero">
        <AnimatePresence mode="wait">
          <motion.div
            key={heroSlide}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className={`absolute inset-0 bg-gradient-to-br ${heroSlides[heroSlide].gradient}`}
          >
            {/* Subtle lace-like decorative pattern overlay */}
            <div className={`absolute inset-0 bg-gradient-to-t ${heroSlides[heroSlide].overlay}`} />

            {/* Text overlay — bottom left (RTL: bottom right) */}
            <div className="absolute bottom-0 right-0 left-0 px-8 md:px-20 pb-10 md:pb-16 flex flex-col items-start md:items-end">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.7 }}
                className="max-w-lg text-right"
              >
                <p className="text-foreground/50 text-sm md:text-base uppercase tracking-widest mb-2 font-sans">
                  إيريس كيدز بوتيك
                </p>
                <h2 className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold text-primary leading-tight mb-3">
                  {heroSlides[heroSlide].title}
                </h2>
                <p className="text-foreground/70 text-base md:text-xl mb-6 font-sans">
                  {heroSlides[heroSlide].subtitle}
                </p>
                <button
                  onClick={() => {
                    setActiveNav(heroSlides[heroSlide].cat);
                    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="bg-primary text-primary-foreground px-7 py-3 rounded-full font-medium text-sm md:text-base hover:bg-primary/90 transition-all hover:-translate-y-0.5 shadow-md"
                  data-testid={`hero-cta-${heroSlide}`}
                >
                  {heroSlides[heroSlide].cta}
                </button>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Prev / Next */}
        <button
          onClick={() => setHeroSlide((p) => (p - 1 + heroSlides.length) % heroSlides.length)}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/70 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white"
          data-testid="btn-hero-prev"
        >
          <ChevronRight className="w-5 h-5 text-primary" />
        </button>
        <button
          onClick={() => setHeroSlide((p) => (p + 1) % heroSlides.length)}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/70 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white"
          data-testid="btn-hero-next"
        >
          <ChevronLeft className="w-5 h-5 text-primary" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              onClick={() => setHeroSlide(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${heroSlide === i ? "w-7 bg-primary" : "w-1.5 bg-primary/30 hover:bg-primary/50"}`}
              data-testid={`hero-dot-${i}`}
            />
          ))}
        </div>
      </section>

      {/* ── 4. CATEGORY MENU (à la Tots) ────────────────── */}
      <section className="py-14 px-4 md:px-8 max-w-screen-xl mx-auto">
        <h2 className="font-serif text-2xl md:text-3xl text-primary text-center font-semibold mb-8 tracking-wide">
          التشكيلات
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
          {categoryCards.map((card, i) => (
            <motion.button
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              onClick={() => {
                setActiveNav(card.cat);
                document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="relative aspect-[2/3] rounded-2xl overflow-hidden group cursor-pointer shadow-sm hover:shadow-lg transition-shadow"
              data-testid={`category-card-${i}`}
            >
              {/* Background gradient simulating a photo */}
              <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} group-hover:scale-105 transition-transform duration-500`} />
              {/* Subtle pattern dots */}
              <div className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                  color: "rgba(100,80,60,0.5)"
                }}
              />
              {/* Icon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <card.icon className="w-16 h-16 md:w-20 md:h-20 text-white/30 group-hover:text-white/40 transition-colors" strokeWidth={0.8} />
              </div>
              {/* Label overlay at bottom */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/40 to-transparent px-4 py-5">
                <p className="font-serif text-white font-semibold text-lg md:text-xl leading-tight">{card.label}</p>
                <p className="text-white/70 text-xs font-sans mt-0.5 tracking-widest">{card.sublabel}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* ── 5. PRODUCT GRID ─────────────────────────────── */}
      <section id="products" className="py-10 px-4 md:px-8 max-w-screen-xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <motion.h2
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="font-serif text-2xl md:text-3xl text-primary font-semibold"
          >
            {searchQuery
              ? `نتائج البحث: "${searchQuery}"`
              : activeNav === "الكل" ? "جميع المنتجات" : activeNav}
          </motion.h2>
          {displayProducts.length > 0 && (
            <span className="text-sm text-foreground/40 font-sans">{displayProducts.length} منتج</span>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeNav + searchQuery}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5"
          >
            {displayProducts.length === 0 ? (
              <div className="col-span-full text-center py-20 text-foreground/30 font-sans">
                لا توجد نتائج
              </div>
            ) : (
              displayProducts.map((prod, idx) => {
                const inCart = cart.find((i) => i.id === prod.id);
                const justAdded = addedId === prod.id;

                return (
                  <motion.div
                    key={prod.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    className="bg-card rounded-2xl overflow-hidden border border-border/30 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group"
                    data-testid={`product-${prod.id}`}
                  >
                    {/* Image placeholder */}
                    <div className={`relative w-full aspect-[3/4] bg-gradient-to-br ${prod.gradient} flex items-center justify-center overflow-hidden`}>
                      <prod.icon className="w-14 h-14 text-primary/20 group-hover:scale-110 transition-transform duration-500" strokeWidth={0.8} />
                      {/* Tag badge */}
                      {prod.tag && (
                        <span className="absolute top-2.5 right-2.5 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {prod.tag}
                        </span>
                      )}
                      {/* Cart qty indicator */}
                      {inCart && (
                        <span className="absolute top-2.5 left-2.5 bg-[#25D366] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                          {inCart.qty}
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-3 space-y-2.5">
                      <div>
                        <h3 className="font-serif text-sm md:text-base font-medium text-primary leading-snug">{prod.name}</h3>
                        <p className="text-foreground/50 text-xs md:text-sm font-sans mt-0.5">₪{prod.price}</p>
                      </div>
                      <button
                        onClick={() => addToCart(prod)}
                        className={`w-full py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium flex items-center justify-center gap-1.5 transition-all ${
                          justAdded
                            ? "bg-accent/60 text-foreground/70 scale-98"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/70 active:scale-95"
                        }`}
                        data-testid={`add-to-cart-${prod.id}`}
                      >
                        {justAdded ? (
                          "✓ تمت الإضافة"
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            أضيفي للسلة
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* ── 6. WHATSAPP BANNER ──────────────────────────── */}
      <section className="my-10 mx-4 md:mx-8 max-w-screen-xl lg:mx-auto rounded-3xl bg-gradient-to-br from-secondary/60 to-secondary/30 border border-secondary/50 px-6 py-14 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-lg mx-auto space-y-5"
        >
          <h2 className="font-serif text-3xl md:text-4xl text-primary font-semibold">تواصلي معنا</h2>
          <p className="text-foreground/70 text-base md:text-lg font-sans leading-relaxed">
            اطلبي عبر واتساب وسنوصل لجميع المناطق — نرد بسرعة على كل الاستفسارات
          </p>
          <motion.a
            href={WA_BASE}
            target="_blank"
            rel="noopener noreferrer"
            animate={{ boxShadow: ["0 0 0 0 rgba(37,211,102,0.4)", "0 0 0 16px rgba(37,211,102,0)"] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-flex items-center gap-3 bg-[#25D366] text-white px-9 py-4 rounded-full font-bold text-lg hover:bg-[#20c45e] transition-colors shadow-lg"
            data-testid="btn-wa-cta"
          >
            <FaWhatsapp className="w-6 h-6" />
            تواصل على واتساب
          </motion.a>
        </motion.div>
      </section>

      {/* ── 7. FOOTER ───────────────────────────────────── */}
      <footer className="border-t border-border/50 bg-background mt-6 py-12 px-6">
        <div className="max-w-screen-xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-foreground/50">
          <div className="font-serif text-primary text-lg font-semibold">Iris Kids Boutique</div>
          <div className="flex items-center gap-5">
            <a href="https://instagram.com/iris_kids_boutique" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-primary transition-colors" data-testid="link-instagram">
              <Instagram className="w-4 h-4" />
              @iris_kids_boutique
            </a>
            <span className="hidden md:block">·</span>
            <span className="font-serif">طمرة، فلسطين</span>
          </div>
          <p>© {new Date().getFullYear()} Iris Kids Boutique</p>
        </div>
      </footer>

      {/* ── FLOATING CART (mobile, when items exist) ─────── */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && (
          <motion.button
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            onClick={() => setCartOpen(true)}
            className="fixed bottom-5 left-5 z-50 flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-full shadow-xl font-medium text-sm hover:bg-primary/90 transition-colors"
            data-testid="btn-floating-cart"
          >
            <ShoppingBag className="w-4 h-4" />
            السلة ({cartCount})
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
