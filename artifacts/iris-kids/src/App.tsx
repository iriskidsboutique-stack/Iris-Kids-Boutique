import { motion } from "framer-motion";
import { MessageCircle, Baby, Shirt, Star, Gift, Instagram } from "lucide-react";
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

const DecorativeFrame = ({ children }: { children: React.ReactNode }) => (
  <div className="relative inline-block py-6 px-10">
    <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-primary/30"></div>
    <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-primary/30"></div>
    <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-primary/30"></div>
    <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-primary/30"></div>
    {children}
  </div>
);

export default function App() {
  return (
    <div dir="rtl" lang="ar" className="min-h-[100dvh] w-full font-sans bg-background text-foreground overflow-x-hidden selection:bg-secondary/40">
      
      {/* Background blobs for soft texture */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 flex justify-center">
        <div className="w-[800px] h-[800px] bg-secondary/10 rounded-full blur-3xl absolute -top-40 -right-40 opacity-60"></div>
        <div className="w-[600px] h-[600px] bg-accent/10 rounded-full blur-3xl absolute top-80 -left-20 opacity-60"></div>
      </div>

      <main className="relative z-10">
        
        {/* 1. Hero Section */}
        <section className="min-h-[85vh] flex flex-col items-center justify-center text-center px-4 pt-20 pb-10">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-3xl mx-auto space-y-8 flex flex-col items-center"
          >
            <DecorativeFrame>
              <h1 className="font-serif text-5xl md:text-7xl font-semibold text-primary tracking-wide">
                Iris Kids Boutique
              </h1>
            </DecorativeFrame>
            
            <p className="font-serif italic text-primary/70 text-lg md:text-xl tracking-widest mt-0">
              Chic clothes for little ones
            </p>

            <div className="w-12 h-px bg-primary/20 mx-auto my-6"></div>

            <p className="text-xl md:text-3xl text-foreground/90 leading-relaxed font-serif max-w-2xl">
              أجمل الملابس لأجمل المواليد — متجر متخصص في ملابس الأطفال الراقية
            </p>

            <motion.a 
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-10 inline-flex items-center gap-3 bg-secondary text-secondary-foreground px-8 py-4 rounded-full font-medium text-lg shadow-sm hover:shadow-md transition-all hover:-translate-y-1"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              data-testid="link-whatsapp-hero"
            >
              <FaWhatsapp className="w-6 h-6" />
              <span>تواصل معنا على واتساب</span>
            </motion.a>
          </motion.div>
        </section>

        <DecorativeDivider />

        {/* 2. About Section */}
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

        {/* 3. Product Categories */}
        <section className="py-16 px-6">
          <div className="max-w-6xl mx-auto">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-serif text-4xl text-primary font-semibold text-center mb-16"
            >
              تشكيلتنا
            </motion.h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  title: "أطقم للمواليد",
                  desc: "تشكيلة فاخرة من الأطقم الكاملة للمواليد الجدد، بقطن ناعم ومريح",
                  icon: Baby,
                  bgClass: "bg-gradient-to-br from-secondary/40 to-secondary/10",
                  id: "newborn"
                },
                {
                  title: "من أشهر حتى سنة",
                  desc: "ملابس أنيقة مناسبة لكل مراحل النمو الأولى",
                  icon: Shirt,
                  bgClass: "bg-gradient-to-br from-accent/40 to-accent/10",
                  id: "months"
                },
                {
                  title: "فساتين مميزة",
                  desc: "فساتين راقية بتفاصيل الدانتيل والكشكش لإطلالة ملكية",
                  icon: Star,
                  bgClass: "bg-gradient-to-br from-[#fff7ed]/80 to-[#ffedd5]/40",
                  id: "dresses"
                },
                {
                  title: "عيد الأضحى 2026",
                  desc: "تشكيلة خاصة بمناسبة عيد الأضحى المبارك، بألوان وتصاميم احتفالية",
                  icon: Gift,
                  bgClass: "bg-gradient-to-br from-[#e9d5ff]/60 to-[#f3e8ff]/30",
                  id: "eid"
                }
              ].map((card, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  className={`rounded-2xl p-8 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow border border-border/40 ${card.bgClass}`}
                  data-testid={`card-category-${card.id}`}
                >
                  <div className="w-16 h-16 rounded-full bg-white/60 flex items-center justify-center mb-6 shadow-sm">
                    <card.icon className="w-8 h-8 text-primary" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-primary mb-4">{card.title}</h3>
                  <p className="text-foreground/80 leading-relaxed font-sans">{card.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. WhatsApp CTA Section */}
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

        {/* 5. Footer */}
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
