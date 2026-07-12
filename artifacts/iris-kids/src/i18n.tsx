import { createContext, useContext, useState, type ReactNode } from "react";

export type Lang = "ar" | "he";

const dict = {
  ar: {
    ticker1: "🚚 توصيل لجميع المناطق — اطلبي عبر واتساب",
    ticker2: "🌸 أطقم المواليد — جودة فاخرة وراحة تامة",
    waHello: "مرحباً إيريس كيدز 👋",
    waWant: "أريد طلب المنتجات التالية:",
    waTotal: "المجموع",
    waConfirm: "أرجو التواصل لتأكيد الطلب 🌸",
    waDiscount: "خصم",
    home: "الرئيسية",
    newArrivals: "وصل حديثاً",
    login: "تسجيل الدخول",
    waContact: "تواصل معنا على واتساب",
    langName: "العربية",
    langSwitch: "עברית",
    cartTitle: "سلة التسوق",
    cartEmpty: "السلة فارغة",
    browseProducts: "تصفحي المنتجات",
    perPiece: "قطعة",
    total: "المجموع",
    sendOrder: "أرسلي الطلب على واتساب",
    waAutoNote: "سيتم فتح واتساب مع تفاصيل طلبك تلقائياً",
    all: "الكل",
    menuAria: "القائمة",
    searchPlaceholder: "ابحثي عن منتج...",
    collections: "التشكيلات",
    allProducts: "جميع المنتجات",
    searchResults: "نتائج البحث",
    productCount: "منتج",
    showAll: "عرض الكل",
    sections: "الأقسام",
    contactUs: "تواصل معنا",
    orderNow: "اطلبي الآن",
    noResults: "لا توجد نتائج",
    loadingProducts: "جاري تحميل المنتجات…",
    loadError: "تعذّر تحميل المنتجات — تحققي من الاتصال",
    retry: "إعادة المحاولة",
    discount: "خصم",
    viewDetails: "عرض التفاصيل",
    addToCart: "أضيفي للسلة",
    added: "✓ تمت الإضافة",
    addedToCart: "✓ تمت الإضافة للسلة",
    contactTitle: "تواصلي معنا",
    contactSub: "اطلبي الآن عبر واتساب — نرد بسرعة ونوصل لجميع المناطق",
    waOrderNow: "واتساب — اطلبي الآن",
    manageProducts: "إدارة المنتجات",
    cart: "السلة",
    shopNow: "تسوقي الآن",
    slideAria: "الشريحة",
    soldOut: "نفدت الكمية",
    chooseSize: "اختاري المقاس",
    pleaseChooseSize: "⚠ الرجاء اختيار المقاس",
    sizeSoldOut: "نفد",
  },
  he: {
    ticker1: "🚚 משלוח לכל האזורים — הזמיני בוואטסאפ",
    ticker2: "🌸 סטים לתינוקות — איכות יוקרתית ונוחות מושלמת",
    waHello: "שלום איריס קידס 👋",
    waWant: "אני רוצה להזמין את המוצרים הבאים:",
    waTotal: "סה\"כ",
    waConfirm: "אשמח שתחזרו אליי לאישור ההזמנה 🌸",
    waDiscount: "הנחה",
    home: "ראשי",
    newArrivals: "חדש באתר",
    login: "התחברות",
    waContact: "צרי קשר בוואטסאפ",
    langName: "עברית",
    langSwitch: "العربية",
    cartTitle: "סל הקניות",
    cartEmpty: "הסל ריק",
    browseProducts: "עייני במוצרים",
    perPiece: "יחידה",
    total: "סה\"כ",
    sendOrder: "שלחי את ההזמנה בוואטסאפ",
    waAutoNote: "וואטסאפ ייפתח עם פרטי ההזמנה אוטומטית",
    all: "הכל",
    menuAria: "תפריט",
    searchPlaceholder: "חפשי מוצר...",
    collections: "הקולקציות",
    allProducts: "כל המוצרים",
    searchResults: "תוצאות חיפוש",
    productCount: "מוצרים",
    showAll: "הצגת הכל",
    sections: "קטגוריות",
    contactUs: "צרו קשר",
    orderNow: "הזמיני עכשיו",
    noResults: "אין תוצאות",
    loadingProducts: "טוען מוצרים…",
    loadError: "לא הצלחנו לטעון את המוצרים — בדקי את החיבור",
    retry: "נסי שוב",
    discount: "הנחה",
    viewDetails: "צפייה בפרטים",
    addToCart: "הוסיפי לסל",
    added: "✓ נוסף לסל",
    addedToCart: "✓ נוסף לסל",
    contactTitle: "צרי איתנו קשר",
    contactSub: "הזמיני עכשיו דרך וואטסאפ — עונים מהר ומשלוחים לכל האזורים",
    waOrderNow: "וואטסאפ — הזמיני עכשיו",
    manageProducts: "ניהול מוצרים",
    cart: "סל",
    shopNow: "לקנייה עכשיו",
    slideAria: "שקופית",
    soldOut: "אזל מהמלאי",
    chooseSize: "בחרי מידה",
    pleaseChooseSize: "⚠ נא לבחור מידה",
    sizeSoldOut: "אזל",
  },
} as const;

export type TKey = keyof typeof dict.ar;

const STORAGE_KEY = "iris_lang";

function loadLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "he" ? "he" : "ar";
  } catch {
    return "ar";
  }
}

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TKey) => string;
}

const LangContext = createContext<LangCtx>({
  lang: "ar",
  setLang: () => {},
  t: (k) => dict.ar[k],
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadLang);
  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
  };
  const t = (k: TKey) => dict[lang][k];
  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
