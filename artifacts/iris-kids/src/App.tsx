import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageCircle, 
  Baby, 
  Shirt, 
  Star, 
  Gift, 
  Instagram,
  Truck,
  Heart,
  Sparkles,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

const WHATSAPP_LINK = "https://wa.me/972501234567";

const DecorativeDivider = () => (
  <div className="flex items-center justify-center py-12">
    <div className="w-16 h-px bg-border/60"></div>
    <div className="px-4 text-muted-foreground/40">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="currentColor"/>
      </svg>
    </div>
    <div className="w-16 h-px bg-border/60"></div>
  </div>
);

const slides = [
  {
    bg: "from-[#f9e4ea] to-[#fdf6f0]",
    title: "أطقم المواليد الجديدة — أناقة من اليوم الأول",
    subtitle: "اكتشفي التشكيلة الجديدة الآن"
  },
  {
    bg: "from-[#d4ead9] to-[#f5f9f6]",
    title: "تشكيلة من أشهر حتى سنة — ملابس تنمو مع طفلك",
    subtitle: "راحة وأناقة في كل خطوة"
  },
  {
    bg: "from-[#e8dff5] to-[#fdf8ff]",
    title: "عيد الأضحى 2026 — أطقم احتفالية فاخرة",
    subtitle: "إطلالة استثنائية لأيام العيد"
  }
];

const categories = ["أطقم للمواليد", "من أشهر حتى سنة", "فساتين مميزة", "عيد الأضحى 2026"];

const features = [
  { icon: Star, title: "جودة عالية", desc: "نختار أجود الأقمشة الطبيعية والناعمة الآمنة لبشرة طفلك", bg: "bg-secondary/30" },
  { icon: Truck, title: "توصيل سريع", desc: "نوصل لجميع المناطق بسرعة وأمان من مدينة طمرة", bg: "bg-accent/30" },
  { icon: Heart, title: "ثقة العملاء", desc: "مئات الأمهات يثقن بنا لإطلالة أطفالهن المميزة", bg: "bg-[#e8dff5]/60" }
];

const products = [
  { name: "طقم مولود كامل", price: "₪ 89", icon: Baby, gradient: "from-[#fce7ef] to-[#fff0f5]" },
  { name: "فستان دانتيل ورود", price: "₪ 120", icon: Star, gradient: "from-[#e8dff5] to-[#f5f0ff]" },
  { name: "طقم صيفي 3-6 أشهر", price: "₪ 75", icon: Shirt, gradient: "from-[#d4ead9] to-[#eef7f0]" },
  { name: "بدلة عيد الأضحى", price: "₪ 150", icon: Gift, gradient: "from-[#fff3e0] to-[#fff9f0]" },
  { name: "قطعة نيوبورن وردي", price: "₪ 65", icon: Baby, gradient: "from-[#fce7ef] to-[#fdf0f4]" },
  { name: "فستان مميز كريم", price: "₪ 135", icon: Star, gradient: "from-[#fdf6ec] to-[#fffaf4]" },
];

export default function App() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  return (
    <div dir="rtl" lang="ar" className="min-h-[100dvh] w-full font-sans bg-background text-foreground overflow-x-hidden selection:bg-secondary/40">
      
      {/* 1. TOP ANNOUNCEMENT BANNER */}
      <div 
        className="w-full bg-secondary/70 text-primary py-2 text-center text-sm font-medium sticky top-0 z-50 backdrop-blur-md"
        data-testid="banner-announcement"
      >
        🚚 توصيل مجاني لجميع المناطق — تواصلي معنا على واتساب للطلب
      </div>

      {/* 2. STICKY HEADER / NAV */}
      <header 
        className={`sticky top-[36px] z-40 w-full transition-all duration-300 bg-background/95 backdrop-blur-md ${isScrolled ? 'shadow-sm py-3' : 'py-4'}`}
        data-testid="header-nav"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="font-serif text-xl font-semibold text-primary">
            Iris Kids Boutique
          </div>
          <a 
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-full text-sm font-medium hover:bg-secondary/80 transition-colors"
          >
            <FaWhatsapp className="w-4 h-4" />
            <span>تواصل معنا</span>
          </a>
        </div>
      </header>

      {/* Category Pills */}
      <div className="w-full border-b border-border/40 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-auto flex flex-nowrap md:justify-center gap-3 py-4 scrollbar-hide">
          {categories.map((cat, idx) => (
            <button
              key={idx}
              data-testid={`tab-category-${idx}`}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 px-5 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'bg-card text-primary border border-border/40 hover:bg-muted'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Background blobs for soft texture */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 flex justify-center">
        <div className="w-[800px] h-[800px] bg-secondary/10 rounded-full blur-3xl absolute -top-40 -right-40 opacity-60"></div>
        <div className="w-[600px] h-[600px] bg-accent/10 rounded-full blur-3xl absolute top-80 -left-20 opacity-60"></div>
      </div>

      <main className="relative z-10">
        
        {/* 3. HERO BANNER CAROUSEL */}
        <section className="relative w-full h-[50vh] md:h-[60vh] overflow-hidden group">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              className={`absolute inset-0 bg-gradient-to-r ${slides[currentSlide].bg} flex flex-col items-center justify-center text-center px-6`}
              data-testid={`carousel-slide-${currentSlide}`}
            >
              <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-primary font-semibold max-w-4xl leading-tight mb-4">
                {slides[currentSlide].title}
              </h2>
              <p className="text-primary/70 text-lg md:text-xl font-sans mb-8">
                {slides[currentSlide].subtitle}
              </p>
              <a 
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary text-primary-foreground px-8 py-3 rounded-full font-medium hover:bg-primary/90 transition-transform hover:-translate-y-0.5 shadow-sm"
              >
                تسوقي الآن
              </a>
            </motion.div>
          </AnimatePresence>

          {/* Arrows */}
          <button 
            onClick={prevSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0"
            data-testid="btn-prev"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button 
            onClick={nextSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0"
            data-testid="btn-next"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                data-testid={`dot-${idx}`}
                className={`w-2.5 h-2.5 rounded-full transition-all ${currentSlide === idx ? 'bg-primary w-6' : 'bg-primary/30 hover:bg-primary/50'}`}
              />
            ))}
          </div>
        </section>

        {/* 4. WHY CHOOSE US BLOCK */}
        <section className="py-20 px-6 max-w-7xl mx-auto" data-testid="section-why-us">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-serif text-3xl md:text-4xl text-primary text-center font-semibold mb-12"
          >
            لماذا تختارين إيريس كيدز؟
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feat, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="bg-card rounded-2xl p-6 text-center border border-border/30 shadow-sm flex flex-col items-center"
              >
                <div className={`w-14 h-14 rounded-full ${feat.bg} flex items-center justify-center mb-4`}>
                  <feat.icon className="w-7 h-7 text-primary" strokeWidth={1.5} />
                </div>
                <h3 className="font-serif text-xl font-semibold text-primary mb-3">{feat.title}</h3>
                <p className="text-foreground/70 leading-relaxed font-sans">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <DecorativeDivider />

        {/* 5. BEST SELLERS PRODUCT GRID */}
        <section className="py-16 px-6 max-w-7xl mx-auto">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-serif text-4xl text-primary font-semibold text-center mb-12"
          >
            الأكثر مبيعاً
          </motion.h2>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
            {products.map((prod, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="bg-card rounded-2xl overflow-hidden border border-border/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all group"
                data-testid={`card-product-${idx}`}
              >
                <div className={`w-full aspect-[3/4] bg-gradient-to-br ${prod.gradient} flex items-center justify-center relative overflow-hidden`}>
                  <prod.icon className="w-16 h-16 text-primary/30 group-hover:scale-110 transition-transform duration-500" strokeWidth={1} />
                </div>
                <div className="p-4 flex flex-col gap-3">
                  <div>
                    <h3 className="font-medium text-base text-primary font-serif line-clamp-1">{prod.name}</h3>
                    <p className="text-sm text-foreground/70 font-sans mt-1">{prod.price}</p>
                  </div>
                  <a 
                    href={WHATSAPP_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80 py-2 rounded-full text-sm font-medium flex items-center justify-center transition-colors"
                    data-testid={`btn-order-${idx}`}
                  >
                    🛍 اطلبي على واتساب
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        <DecorativeDivider />

        {/* 6. About Section */}
        <section className="py-16 px-6 relative">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl mx-auto text-center space-y-6"
          >
            <h2 className="font-serif text-4xl text-primary font-semibold">من نحن</h2>
            <p className="text-lg md:text-xl leading-loose text-foreground/80 font-sans">
              نقدم لكم أرقى وأجمل ملابس الأطفال بتصاميم استثنائية تجمع بين الأناقة والراحة. نولي اهتماماً بالغاً بأدق التفاصيل لضمان راحة طفلكم وإطلالته المميزة. متجرنا الإلكتروني يتخذ من مدينة طمرة مقراً له، ونوفر خدمة التوصيل لجميع المناطق.
            </p>
          </motion.div>
        </section>

        <DecorativeDivider />

        {/* 7. WhatsApp CTA Section */}
        <section className="py-24 px-6 mt-12 bg-gradient-to-b from-transparent to-accent/15 border-t border-accent/20">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl mx-auto text-center space-y-8"
          >
            <h2 className="font-serif text-4xl text-primary font-semibold">تواصلي معنا</h2>
            <p className="text-xl text-foreground/80">اطلبي الآن عبر واتساب ونوفر لك التوصيل لجميع المناطق</p>
            
            <div className="pt-6">
              <motion.a 
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                animate={{ 
                  boxShadow: ["0px 0px 0px 0px rgba(107, 167, 129, 0.4)", "0px 0px 0px 15px rgba(107, 167, 129, 0)"] 
                }}
                transition={{ duration: 2, repeat: Infinity }}
                className="inline-flex items-center gap-3 bg-[#5db471] text-white px-10 py-5 rounded-full font-bold text-xl hover:bg-[#4d9c5e] transition-colors"
                data-testid="button-whatsapp-footer"
              >
                <MessageCircle className="w-7 h-7" />
                <span>واتساب</span>
              </motion.a>
            </div>
          </motion.div>
        </section>

        {/* 8. Footer */}
        <footer className="py-12 px-6 border-t border-border/60 bg-background text-center flex flex-col items-center">
          <h4 className="font-serif text-xl text-primary mb-6">Iris Kids Boutique</h4>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-foreground/70">
            <a 
              href="#" 
              className="flex items-center gap-2 hover:text-primary transition-colors"
              data-testid="link-instagram"
            >
              <Instagram className="w-5 h-5" />
              <span>@iris_kids_boutique</span>
            </a>
            
            <div className="hidden md:block w-1 h-1 rounded-full bg-border"></div>
            
            <div className="flex items-center gap-2">
              <span className="font-serif">طمرة، فلسطين</span>
            </div>
          </div>
          
          <p className="mt-10 text-sm text-foreground/50">
            © {new Date().getFullYear()} Iris Kids Boutique. All rights reserved.
          </p>
        </footer>

      </main>
    </div>
  );
}
