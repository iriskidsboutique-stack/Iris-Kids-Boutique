import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Baby,
  Shirt,
  Star,
  Gift,
  Instagram,
  Truck,
  Heart,
  ShoppingBag,
  Plus,
  Minus,
  X,
  ChevronRight,
  ChevronLeft,
  MessageCircle,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

const WHATSAPP_NUMBER = "972501234567";
const WHATSAPP_BASE = `https://wa.me/${WHATSAPP_NUMBER}`;

type Product = {
  id: number;
  name: string;
  price: number;
  icon: React.ElementType;
  gradient: string;
  category: string;
};

type CartItem = Product & { qty: number };

const products: Product[] = [
  { id: 1, name: "طقم مولود كامل", price: 89, icon: Baby, gradient: "from-[#fce7ef] to-[#fff0f5]", category: "أطقم للمواليد" },
  { id: 2, name: "فستان دانتيل ورود", price: 120, icon: Star, gradient: "from-[#e8dff5] to-[#f5f0ff]", category: "فساتين مميزة" },
  { id: 3, name: "طقم صيفي 3-6 أشهر", price: 75, icon: Shirt, gradient: "from-[#d4ead9] to-[#eef7f0]", category: "من أشهر حتى سنة" },
  { id: 4, name: "بدلة عيد الأضحى", price: 150, icon: Gift, gradient: "from-[#fff3e0] to-[#fff9f0]", category: "عيد الأضحى 2026" },
  { id: 5, name: "طقم نيوبورن وردي", price: 65, icon: Baby, gradient: "from-[#fce7ef] to-[#fdf0f4]", category: "أطقم للمواليد" },
  { id: 6, name: "فستان كريم مميز", price: 135, icon: Star, gradient: "from-[#fdf6ec] to-[#fffaf4]", category: "فساتين مميزة" },
  { id: 7, name: "طقم سروال + قميص", price: 95, icon: Shirt, gradient: "from-[#d4ead9] to-[#f0f9f2]", category: "من أشهر حتى سنة" },
  { id: 8, name: "بدلة احتفالية عيد", price: 165, icon: Gift, gradient: "from-[#e8dff5] to-[#f8f4ff]", category: "عيد الأضحى 2026" },
];

const categories = ["الكل", "أطقم للمواليد", "من أشهر حتى سنة", "فساتين مميزة", "عيد الأضحى 2026"];

const slides = [
  { bg: "from-[#f9e4ea] to-[#fdf6f0]", title: "أطقم المواليد الجديدة", subtitle: "أناقة من اليوم الأول" },
  { bg: "from-[#d4ead9] to-[#f5f9f6]", title: "تشكيلة من أشهر حتى سنة", subtitle: "ملابس تنمو مع طفلك" },
  { bg: "from-[#e8dff5] to-[#fdf8ff]", title: "عيد الأضحى 2026", subtitle: "أطقم احتفالية فاخرة" },
];

const features = [
  { icon: Star, title: "جودة عالية", desc: "أجود الأقمشة الطبيعية الناعمة الآمنة لبشرة طفلك", bg: "bg-secondary/30" },
  { icon: Truck, title: "توصيل سريع", desc: "نوصل لجميع المناطق بسرعة وأمان من مدينة طمرة", bg: "bg-accent/30" },
  { icon: Heart, title: "ثقة العملاء", desc: "مئات الأمهات يثقن بنا لإطلالة أطفالهن المميزة", bg: "bg-[#e8dff5]/60" },
];

function buildWhatsappMessage(cart: CartItem[]): string {
  const lines = cart.map(
    (item) => `• ${item.name} × ${item.qty} — ₪${item.price * item.qty}`
  );
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const msg = [
    "مرحباً إيريس كيدز 👋",
    "أريد طلب المنتجات التالية:",
    "",
    ...lines,
    "",
    `المجموع: ₪${total}`,
    "",
    "شكراً 🌸",
  ].join("\n");
  return `${WHATSAPP_BASE}?text=${encodeURIComponent(msg)}`;
}

function CartDrawer({
  cart,
  onClose,
  onAdd,
  onRemove,
  onDelete,
}: {
  cart: CartItem[];
  onClose: () => void;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Drawer — slides from left (in RTL = cart side) */}
        <motion.div
          className="absolute right-0 top-0 h-full w-full max-w-sm bg-background shadow-2xl flex flex-col"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 260 }}
          data-testid="cart-drawer"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-border/60">
            <h2 className="font-serif text-xl font-semibold text-primary">سلة التسوق</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
              data-testid="btn-close-cart"
            >
              <X className="w-5 h-5 text-foreground/60" />
            </button>
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center gap-4 pb-20">
                <ShoppingBag className="w-16 h-16 text-border" strokeWidth={1} />
                <p className="text-foreground/50 font-sans text-lg">السلة فارغة</p>
                <button
                  onClick={onClose}
                  className="text-primary underline underline-offset-2 text-sm"
                >
                  تصفحي المنتجات
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 bg-card rounded-2xl p-3 border border-border/30"
                  data-testid={`cart-item-${item.id}`}
                >
                  {/* Mini image */}
                  <div
                    className={`w-16 h-16 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center shrink-0`}
                  >
                    <item.icon className="w-7 h-7 text-primary/40" strokeWidth={1.2} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-serif font-medium text-primary text-sm leading-snug">{item.name}</p>
                    <p className="text-foreground/60 text-xs mt-0.5">₪{item.price} للقطعة</p>

                    {/* Qty controls */}
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => onRemove(item.id)}
                        className="w-6 h-6 rounded-full bg-muted hover:bg-secondary/40 flex items-center justify-center transition-colors"
                        data-testid={`btn-qty-minus-${item.id}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-sm font-medium w-5 text-center">{item.qty}</span>
                      <button
                        onClick={() => onAdd(item.id)}
                        className="w-6 h-6 rounded-full bg-muted hover:bg-secondary/40 flex items-center justify-center transition-colors"
                        data-testid={`btn-qty-plus-${item.id}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Line total + delete */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <p className="font-semibold text-primary text-sm">₪{item.price * item.qty}</p>
                    <button
                      onClick={() => onDelete(item.id)}
                      className="text-foreground/30 hover:text-red-400 transition-colors"
                      data-testid={`btn-delete-${item.id}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {cart.length > 0 && (
            <div className="px-6 py-5 border-t border-border/60 space-y-4 bg-background">
              <div className="flex justify-between items-center">
                <span className="font-serif text-lg text-primary font-semibold">المجموع</span>
                <span className="font-bold text-xl text-primary">₪{total}</span>
              </div>
              <a
                href={buildWhatsappMessage(cart)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#1ebe5a] transition-colors shadow-md"
                data-testid="btn-send-whatsapp-order"
              >
                <FaWhatsapp className="w-6 h-6" />
                أرسلي الطلب على واتساب
              </a>
              <p className="text-center text-xs text-foreground/40">
                سيتم فتح واتساب مع تفاصيل طلبك تلقائياً
              </p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [addedId, setAddedId] = useState<number | null>(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentSlide((p) => (p + 1) % slides.length), 4500);
    return () => clearInterval(timer);
  }, []);

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === product.id);
      if (exists) return prev.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  }, []);

  const increaseQty = useCallback((id: number) => {
    setCart((prev) => prev.map((i) => i.id === id ? { ...i, qty: i.qty + 1 } : i));
  }, []);

  const decreaseQty = useCallback((id: number) => {
    setCart((prev) => {
      const item = prev.find((i) => i.id === id);
      if (!item) return prev;
      if (item.qty <= 1) return prev.filter((i) => i.id !== id);
      return prev.map((i) => i.id === id ? { ...i, qty: i.qty - 1 } : i);
    });
  }, []);

  const deleteItem = useCallback((id: number) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  const filteredProducts =
    activeCategory === "الكل"
      ? products
      : products.filter((p) => p.category === activeCategory);

  return (
    <div
      dir="rtl"
      lang="ar"
      className="min-h-[100dvh] w-full font-sans bg-background text-foreground overflow-x-hidden selection:bg-secondary/40"
    >
      {/* Cart Drawer */}
      {cartOpen && (
        <CartDrawer
          cart={cart}
          onClose={() => setCartOpen(false)}
          onAdd={increaseQty}
          onRemove={decreaseQty}
          onDelete={deleteItem}
        />
      )}

      {/* TOP ANNOUNCEMENT BANNER */}
      <div
        className="w-full bg-secondary/70 text-primary py-2 text-center text-sm font-medium"
        data-testid="banner-announcement"
      >
        🚚 توصيل مجاني لجميع المناطق — تواصلي معنا على واتساب للطلب
      </div>

      {/* STICKY HEADER */}
      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 bg-background/95 backdrop-blur-md border-b border-border/30 ${isScrolled ? "shadow-sm py-3" : "py-4"}`}
        data-testid="header-nav"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center gap-4">
          {/* Logo */}
          <div className="font-serif text-xl md:text-2xl font-semibold text-primary whitespace-nowrap">
            Iris Kids Boutique
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <a
              href={WHATSAPP_BASE}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-full text-sm font-medium hover:bg-secondary/80 transition-colors"
              data-testid="link-whatsapp-header"
            >
              <FaWhatsapp className="w-4 h-4" />
              <span>تواصل معنا</span>
            </a>

            {/* Cart button */}
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center justify-center w-11 h-11 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
              data-testid="btn-open-cart"
            >
              <ShoppingBag className="w-5 h-5" />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-1 -left-1 w-5 h-5 bg-[#e75480] text-white text-[10px] font-bold rounded-full flex items-center justify-center"
                    data-testid="cart-count-badge"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      {/* CATEGORY PILLS */}
      <div className="w-full border-b border-border/40 bg-background/80 backdrop-blur-sm sticky top-[57px] z-40">
        <div className="max-w-7xl mx-auto px-4 overflow-x-auto flex flex-nowrap md:justify-center gap-2 py-3 scrollbar-hide">
          {categories.map((cat, idx) => (
            <button
              key={cat}
              data-testid={`tab-category-${idx}`}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card text-primary border border-border/40 hover:bg-muted"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Background blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="w-[700px] h-[700px] bg-secondary/10 rounded-full blur-3xl absolute -top-40 -right-40 opacity-50" />
        <div className="w-[500px] h-[500px] bg-accent/10 rounded-full blur-3xl absolute top-[60vh] -left-20 opacity-50" />
      </div>

      <main className="relative z-10">
        {/* HERO CAROUSEL */}
        <section className="relative w-full h-[50vh] md:h-[62vh] overflow-hidden group">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
              className={`absolute inset-0 bg-gradient-to-br ${slides[currentSlide].bg} flex flex-col items-center justify-center text-center px-6`}
              data-testid={`carousel-slide-${currentSlide}`}
            >
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="font-serif text-4xl md:text-6xl text-primary font-semibold max-w-3xl leading-tight mb-3"
              >
                {slides[currentSlide].title}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="text-primary/70 text-lg md:text-xl mb-8"
              >
                {slides[currentSlide].subtitle}
              </motion.p>
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                onClick={() => {
                  document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="bg-primary text-primary-foreground px-8 py-3 rounded-full font-medium hover:bg-primary/90 transition-all hover:-translate-y-0.5 shadow-sm"
              >
                تسوقي الآن
              </motion.button>
            </motion.div>
          </AnimatePresence>

          {/* Arrows */}
          <button
            onClick={() => setCurrentSlide((p) => (p - 1 + slides.length) % slides.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/70 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white"
            data-testid="btn-prev"
          >
            <ChevronRight className="w-5 h-5 text-primary" />
          </button>
          <button
            onClick={() => setCurrentSlide((p) => (p + 1) % slides.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/70 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white"
            data-testid="btn-next"
          >
            <ChevronLeft className="w-5 h-5 text-primary" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                data-testid={`dot-${idx}`}
                className={`h-2 rounded-full transition-all duration-300 ${currentSlide === idx ? "bg-primary w-6" : "bg-primary/30 w-2 hover:bg-primary/50"}`}
              />
            ))}
          </div>
        </section>

        {/* PRODUCT GRID */}
        <section id="products-section" className="py-14 px-4 max-w-7xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-serif text-3xl md:text-4xl text-primary font-semibold text-center mb-10"
          >
            {activeCategory === "الكل" ? "جميع المنتجات" : activeCategory}
          </motion.h2>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6"
            >
              {filteredProducts.map((prod, idx) => {
                const inCart = cart.find((i) => i.id === prod.id);
                const justAdded = addedId === prod.id;

                return (
                  <motion.div
                    key={prod.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.07 }}
                    className="bg-card rounded-2xl overflow-hidden border border-border/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all group"
                    data-testid={`card-product-${prod.id}`}
                  >
                    {/* Product image placeholder */}
                    <div
                      className={`w-full aspect-[3/4] bg-gradient-to-br ${prod.gradient} flex items-center justify-center relative overflow-hidden`}
                    >
                      <prod.icon
                        className="w-14 h-14 text-primary/25 group-hover:scale-110 transition-transform duration-500"
                        strokeWidth={1}
                      />
                      {inCart && (
                        <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                          {inCart.qty}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-3 flex flex-col gap-2">
                      <div>
                        <h3 className="font-serif font-medium text-sm text-primary leading-snug">{prod.name}</h3>
                        <p className="text-foreground/60 text-xs mt-0.5 font-sans">₪{prod.price}</p>
                      </div>
                      <button
                        onClick={() => addToCart(prod)}
                        className={`w-full py-2 rounded-full text-sm font-medium flex items-center justify-center gap-1.5 transition-all ${
                          justAdded
                            ? "bg-accent text-accent-foreground scale-95"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                        }`}
                        data-testid={`btn-add-cart-${prod.id}`}
                      >
                        {justAdded ? (
                          <>تمت الإضافة ✓</>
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
              })}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* WHY CHOOSE US */}
        <section className="py-16 px-4 bg-muted/30" data-testid="section-why-us">
          <div className="max-w-5xl mx-auto">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-serif text-3xl text-primary text-center font-semibold mb-10"
            >
              لماذا تختارين إيريس كيدز؟
            </motion.h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {features.map((feat, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="bg-card rounded-2xl p-6 text-center border border-border/30 shadow-sm flex flex-col items-center"
                >
                  <div className={`w-13 h-13 rounded-full ${feat.bg} flex items-center justify-center mb-4 p-3`}>
                    <feat.icon className="w-7 h-7 text-primary" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-primary mb-2">{feat.title}</h3>
                  <p className="text-foreground/70 leading-relaxed text-sm font-sans">{feat.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="py-16 px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto text-center space-y-5"
          >
            <h2 className="font-serif text-3xl text-primary font-semibold">من نحن</h2>
            <p className="text-lg leading-loose text-foreground/80 font-sans">
              نقدم لكم أرقى وأجمل ملابس الأطفال بتصاميم استثنائية تجمع بين الأناقة والراحة. نولي اهتماماً بالغاً بأدق التفاصيل لضمان راحة طفلكم وإطلالته المميزة. متجرنا الإلكتروني يتخذ من مدينة طمرة مقراً له، ونوفر خدمة التوصيل لجميع المناطق.
            </p>
          </motion.div>
        </section>

        {/* WHATSAPP CTA */}
        <section className="py-20 px-6 bg-gradient-to-b from-transparent to-accent/15 border-t border-accent/20">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="max-w-xl mx-auto text-center space-y-6"
          >
            <h2 className="font-serif text-3xl text-primary font-semibold">تواصلي معنا</h2>
            <p className="text-foreground/80">اطلبي الآن عبر واتساب ونوفر لك التوصيل لجميع المناطق</p>
            <motion.a
              href={WHATSAPP_BASE}
              target="_blank"
              rel="noopener noreferrer"
              animate={{
                boxShadow: [
                  "0px 0px 0px 0px rgba(37,211,102,0.4)",
                  "0px 0px 0px 14px rgba(37,211,102,0)",
                ],
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-flex items-center gap-3 bg-[#25D366] text-white px-10 py-4 rounded-full font-bold text-lg hover:bg-[#1ebe5a] transition-colors"
              data-testid="button-whatsapp-footer"
            >
              <MessageCircle className="w-6 h-6" />
              تواصل عبر واتساب
            </motion.a>
          </motion.div>
        </section>

        {/* FOOTER */}
        <footer className="py-10 px-6 border-t border-border/60 bg-background text-center flex flex-col items-center gap-4">
          <h4 className="font-serif text-xl text-primary">Iris Kids Boutique</h4>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-foreground/60 text-sm">
            <a
              href="https://instagram.com/iris_kids_boutique"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-primary transition-colors"
              data-testid="link-instagram"
            >
              <Instagram className="w-4 h-4" />
              @iris_kids_boutique
            </a>
            <span className="hidden sm:block w-1 h-1 rounded-full bg-border" />
            <span className="font-serif">طمرة، فلسطين</span>
          </div>
          <p className="text-xs text-foreground/40 mt-2">
            © {new Date().getFullYear()} Iris Kids Boutique. All rights reserved.
          </p>
        </footer>
      </main>

      {/* Floating cart button (mobile, when cart has items) */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setCartOpen(true)}
            className="fixed bottom-6 left-6 z-50 flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-full shadow-lg font-medium text-sm hover:bg-primary/90 transition-colors"
            data-testid="btn-floating-cart"
          >
            <ShoppingBag className="w-5 h-5" />
            <span>السلة ({cartCount})</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
