import { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from "react";
import { motion } from "framer-motion";
import { X, Plus, Trash2, Upload, Lock, Package, LogOut, Image as ImageIcon, LayoutGrid, Pencil, ChevronUp, ChevronDown } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAdminLogin,
  useListProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  getListProductsQueryKey,
  useListHeroSlides,
  useCreateHeroSlide,
  useUpdateHeroSlide,
  useDeleteHeroSlide,
  useReorderHeroSlides,
  getListHeroSlidesQueryKey,
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { TAG_ICONS, parseTag } from "./tagIcons";

const TOKEN_KEY  = "iris_admin_token";
const DRAFT_KEY  = "iris_admin_product_draft";
const MAX_IMAGES = 6;

/** Map API error to a user-friendly Arabic message + log the real cause */
function handleSaveError(err: { status?: number; message?: string }, setSaveError: (s: string) => void) {
  console.error("[AdminPanel] save error — status:", err.status, "| message:", err.message);
  const s = err.status ?? 0;
  if (s === 401) return setSaveError("انتهت الجلسة — سجّلي الدخول مجدداً");
  if (s === 413) return setSaveError("الصور كبيرة جداً — قلّلي عدد الصور أو أعيدي ضغطها");
  if (s === 422) return setSaveError(`خطأ في البيانات — ${err.message ?? "تحقّقي من الحقول"}`);
  if (s >= 500)  return setSaveError(`خطأ في الخادم (${s}) — حاولي مرة أخرى بعد لحظة`);
  return setSaveError(`حدث خطأ (${s || "غير معروف"}) — حاولي مرة أخرى`);
}

/** Resize + convert an image file to WebP (fallback JPEG) via Canvas API */
async function compressImage(file: File, maxSide = 1200): Promise<string> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL("image/webp", 0.82);
        resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = e.target!.result as string;
    };
    reader.readAsDataURL(file);
  });
}

interface Props {
  onClose: () => void;
  /** Render as a standalone full page (/admin route) instead of a modal overlay */
  fullPage?: boolean;
}

type ProductColor = { name: string; nameHe: string; hex: string };
type ProductType  = { name: string; nameHe: string };

type ColorTypeAdderHandle = { flush: () => void };

const ColorTypeAdder = forwardRef<ColorTypeAdderHandle, {
  onAdd: (entry: { name: string; nameHe: string; hex: string }) => void;
  withHex: boolean;
  placeholder: string;
  placeholderHe: string;
  addLabel: string;
}>(function ColorTypeAdder({ onAdd, withHex, placeholder, placeholderHe, addLabel }, ref) {
  const [name, setName] = useState("");
  const [nameHe, setNameHe] = useState("");
  const [hex, setHex] = useState("#cccccc");

  const canAdd = name.trim().length > 0 && (!withHex || hex);
  const handleAdd = () => {
    if (!canAdd) return;
    onAdd({ name: name.trim(), nameHe: nameHe.trim(), hex });
    setName(""); setNameHe(""); setHex("#cccccc");
  };

  useImperativeHandle(ref, () => ({
    flush: () => { if (canAdd) handleAdd(); },
  }), [canAdd, name, nameHe, hex]);

  return (
    <div className="flex gap-2 items-start flex-wrap">
      {withHex && (
        <div className="relative shrink-0">
          <input
            type="color"
            value={hex}
            onChange={e => setHex(e.target.value)}
            className="w-10 h-10 rounded-xl border border-border cursor-pointer p-0.5 bg-card"
            title="اختاري اللون"
          />
        </div>
      )}
      <input
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
        placeholder={placeholder}
        className="flex-1 min-w-0 border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
      />
      <input
        value={nameHe}
        onChange={e => setNameHe(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
        placeholder={placeholderHe}
        className="flex-1 min-w-0 border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
        dir="ltr"
      />
      <button
        type="button"
        onClick={handleAdd}
        disabled={!canAdd}
        className="shrink-0 px-4 h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
      >
        {addLabel}
      </button>
    </div>
  );
});

type FormState = {
  name: string;
  nameHe: string;
  category: string;
  price: string;
  description: string[];
  sizes: string[];
  tag: string;
  images: string[];
  discountPercent: string;
  discountColor: string;
  imagePosition: string;
  imageZoom: number;
  cardImage: string;
  colors: ProductColor[];
  types: ProductType[];
  sku: string;
};

const emptyForm: FormState = {
  name: "", nameHe: "", category: "", price: "",
  description: [], sizes: [], tag: "", images: [],
  discountPercent: "", discountColor: "#dc2626",
  imagePosition: "50% 50%",
  imageZoom: 1,
  cardImage: "",
  colors: [],
  types: [],
  sku: "",
};

/** Interactive focus-point picker for the main product image */
function FocusPointPicker({ src, value, onChange, zoom, onZoomChange }: {
  src: string;
  value: string;
  onChange: (pos: string) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [locked, setLocked] = useState(true);

  // Parse current value into percentages for the dot
  const [dx, dy] = (value || "50% 50%").split(" ").map(v => parseFloat(v) || 50);

  const pickFromEvent = useCallback((clientX: number, clientY: number, target: HTMLDivElement) => {
    const rect = target.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round(((clientY - rect.top) / rect.height) * 100)));
    onChange(`${x}% ${y}%`);
  }, [onChange]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground/50 uppercase tracking-widest">
          نقطة التركيز — اسحبي أو انقري لتحديد الجزء المرئي
        </p>
        <button
          type="button"
          onClick={() => setLocked(l => !l)}
          className={`shrink-0 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-colors ${
            locked
              ? "bg-muted/60 text-foreground/60 border-border/60 hover:border-primary/40"
              : "bg-primary text-primary-foreground border-primary"
          }`}
          data-testid="btn-toggle-focus-lock"
        >
          {locked ? "🔒 مقفول — اضغطي للتعديل" : "🔓 تم — قفل"}
        </button>
      </div>
      {/* Full image with draggable focus dot */}
      <div
        className={`relative rounded-xl overflow-hidden select-none border border-border/40 ${
          locked ? "cursor-default" : "cursor-crosshair touch-none"
        }`}
        style={{ userSelect: "none", opacity: locked ? 0.85 : 1 }}
        onPointerDown={e => { if (locked) return; setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); pickFromEvent(e.clientX, e.clientY, e.currentTarget); }}
        onPointerMove={e => { if (!locked && dragging) pickFromEvent(e.clientX, e.clientY, e.currentTarget); }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <img
          src={src}
          alt=""
          className="w-full h-auto block pointer-events-none"
          draggable={false}
        />
        {/* Focus crosshair dot */}
        <div
          className="absolute w-7 h-7 rounded-full border-[3px] border-white shadow-lg shadow-black/40 pointer-events-none"
          style={{
            left: `${dx}%`, top: `${dy}%`,
            transform: "translate(-50%, -50%)",
            background: "rgba(255,255,255,0.35)",
            backdropFilter: "blur(2px)",
            boxShadow: "0 0 0 1.5px rgba(0,0,0,0.35), 0 2px 8px rgba(0,0,0,0.4)",
          }}
        />
        {/* Dim outside the 4:3 preview zone */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(transparent, transparent)",
          outline: "none",
        }} />
      </div>
      {/* Zoom control */}
      <div className="flex items-center gap-3" dir="rtl">
        <span className="text-[11px] font-semibold text-foreground/50 shrink-0">تصغير ⟵ تكبير</span>
        <input
          type="range"
          min={0.5}
          max={1.2}
          step={0.05}
          value={zoom}
          disabled={locked}
          onChange={e => onZoomChange(Number(e.target.value))}
          className="flex-1 accent-primary disabled:opacity-40"
          dir="ltr"
          data-testid="slider-image-zoom"
        />
        <span className="text-[11px] font-mono text-foreground/50 shrink-0 w-10 text-center">{Math.round(zoom * 100)}%</span>
        {zoom !== 1 && !locked && (
          <button
            type="button"
            onClick={() => onZoomChange(1)}
            className="shrink-0 text-[10px] px-2 py-1 rounded-full border border-border/60 text-foreground/50 hover:border-primary/40"
            data-testid="btn-reset-zoom"
          >
            إعادة تعيين
          </button>
        )}
      </div>
      {/* Live 4:3 preview — exactly what customers see */}
      <p className="text-[10px] text-foreground/40 text-center">معاينة ما يراه العميل ↓</p>
      <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-border/40 bg-background">
        <img
          src={src}
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{
            objectPosition: value || "50% 50%",
            transform: `scale(${zoom})`,
            transformOrigin: value || "50% 50%",
          }}
          draggable={false}
        />
        <div className="absolute inset-0 ring-2 ring-secondary/50 ring-inset rounded-xl pointer-events-none" />
      </div>
    </div>
  );
}

type TextRow = {
  text: string;
  textHe: string;
  align: "right" | "center" | "left";
  font: "default" | "tajawal" | "cairo" | "lemonada" | "noto";
  size: "xs" | "sm" | "md" | "lg" | "xl";
};

const EMPTY_ROW: TextRow = { text: "", textHe: "", align: "right", font: "default", size: "md" };

const SLIDE_FONT_MAP: Record<string, string> = {
  default: "Amiri, serif",
  tajawal: "Tajawal, sans-serif",
  cairo: "Cairo, sans-serif",
  lemonada: "Lemonada, cursive",
  noto: "Noto Naskh Arabic, serif",
};

const SLIDE_SIZE_CLASS: Record<string, string> = {
  xs: "text-[9px]", sm: "text-sm", md: "text-base", lg: "text-xl", xl: "text-2xl",
};

function SlidePreview({ form }: { form: SlideForm }) {
  return (
    <div className="relative w-full rounded-xl overflow-hidden bg-gray-900" style={{ height: 220 }}>
      {form.image
        ? <img src={form.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
        : <div className="absolute inset-0 flex items-center justify-center text-white/20 text-xs">لا توجد صورة</div>
      }
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 px-4 pb-4 space-y-0.5">
        <div className="text-right mb-1">
          <span className="text-white/50 text-[7px] uppercase tracking-widest font-sans">Iris Kids Boutique</span>
          <div className="h-px mt-0.5 opacity-60" style={{ backgroundColor: "hsl(38 52% 60%)" }} />
        </div>
        {form.textRows.filter(r => r.text.trim()).map((row, i) => (
          <div key={i} className={row.align === "center" ? "text-center" : row.align === "left" ? "text-left" : "text-right"}>
            <span className={`text-white font-bold leading-tight block ${SLIDE_SIZE_CLASS[row.size] ?? "text-base"}`} style={{ fontFamily: SLIDE_FONT_MAP[row.font] ?? "Amiri, serif" }}>
              {row.text || <span className="text-white/25 italic text-xs">نص السطر...</span>}
            </span>
          </div>
        ))}
        {form.promoText.trim() && (
          <div className="pt-1 text-right">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-white text-[9px] font-bold" style={{ backgroundColor: form.promoColor }}>{form.promoText}</span>
          </div>
        )}
        {form.ctaText.trim() && (
          <div className="pt-1 text-right">
            <span className="inline-block px-3 py-1 rounded-full text-[9px] font-semibold" style={{ border: "1px solid hsl(38 52% 60%)", color: "hsl(38 72% 85%)" }}>{form.ctaText}</span>
          </div>
        )}
      </div>
    </div>
  );
}

type SlideForm = {
  id: number | null;
  image: string;
  textRows: TextRow[];
  promoText: string;
  promoTextHe: string;
  promoColor: string;
  ctaText: string;
  ctaTextHe: string;
  category: string;
};

const emptySlide: SlideForm = {
  id: null, image: "",
  textRows: [{ ...EMPTY_ROW }],
  promoText: "", promoTextHe: "", promoColor: "#dc2626",
  ctaText: "", ctaTextHe: "", category: "",
};

const PROMO_COLORS = [
  { hex: "#dc2626", label: "أحمر" },
  { hex: "#ea580c", label: "برتقالي" },
  { hex: "#ca8a04", label: "ذهبي" },
  { hex: "#16a34a", label: "أخضر" },
  { hex: "#db2777", label: "زهري" },
  { hex: "#7c3aed", label: "بنفسجي" },
];

function RowDiscountEditor({ productId, price, discountPercent, discountColor, pending, onSet }: {
  productId: number;
  price: number;
  discountPercent: number | null;
  discountColor: string | null;
  pending: boolean;
  onSet: (percent: number | null, color: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pct, setPct] = useState(discountPercent ? String(discountPercent) : "");
  const [color, setColor] = useState(discountColor || "#dc2626");
  const valid = /^\d+$/.test(pct) && Number(pct) >= 1 && Number(pct) <= 99;

  if (!open) {
    return (
      <div className="mt-2 pr-[68px] flex items-center gap-2 flex-wrap">
        {discountPercent ? (
          <>
            <span
              className="text-[11px] font-bold text-white px-2 py-0.5 rounded-full"
              style={{ backgroundColor: discountColor || "#dc2626" }}
            >
              خصم {discountPercent}%
            </span>
            <span className="text-[11px] text-foreground/45">
              <span className="line-through">₪{price}</span>{" "}
              <span className="font-bold" style={{ color: discountColor || "#dc2626" }}>
                ₪{Math.round((price * (100 - discountPercent)) / 100)}
              </span>
            </span>
            <button
              onClick={() => { setPct(String(discountPercent)); setColor(discountColor || "#dc2626"); setOpen(true); }}
              className="text-[11px] text-secondary underline underline-offset-2 font-medium"
              data-testid={`edit-discount-${productId}`}
            >
              تعديل
            </button>
            <button
              onClick={() => onSet(null, null)}
              disabled={pending}
              className="text-[11px] text-red-400 underline underline-offset-2 font-medium disabled:opacity-40"
              data-testid={`remove-discount-${productId}`}
            >
              إزالة الخصم
            </button>
          </>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="text-[11px] text-secondary underline underline-offset-2 font-medium"
            data-testid={`add-discount-${productId}`}
          >
            + إضافة خصم
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2 pr-[68px] space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="number" min={1} max={99} placeholder="%"
          value={pct}
          onChange={e => setPct(e.target.value)}
          className="w-20 border border-border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
          data-testid={`discount-input-${productId}`}
        />
        <div className="flex gap-1.5">
          {PROMO_COLORS.map(c => (
            <button
              key={c.hex}
              type="button"
              onClick={() => setColor(c.hex)}
              className={`w-5 h-5 rounded-full border-2 transition-all ${
                color === c.hex ? "border-primary scale-110" : "border-transparent opacity-70"
              }`}
              style={{ backgroundColor: c.hex }}
              title={c.label}
            />
          ))}
        </div>
      </div>
      {valid && (
        <p className="text-[11px] text-foreground/50">
          السعر بعد الخصم:{" "}
          <span className="font-bold" style={{ color }}>
            ₪{Math.round((price * (100 - Number(pct))) / 100)}
          </span>{" "}
          <span className="line-through">₪{price}</span>
        </p>
      )}
      <div className="flex items-center gap-2">
        <button
          onClick={() => { if (valid) { onSet(Number(pct), color); setOpen(false); } }}
          disabled={!valid || pending}
          className="text-[11px] bg-primary text-primary-foreground px-3 py-1.5 rounded-lg font-semibold disabled:opacity-40"
          data-testid={`save-discount-${productId}`}
        >
          حفظ الخصم
        </button>
        <button
          onClick={() => setOpen(false)}
          className="text-[11px] text-foreground/40 underline underline-offset-2"
        >
          إلغاء
        </button>
      </div>
    </div>
  );
}

export default function AdminPanel({ onClose, fullPage = false }: Props) {
  const [authed, setAuthed]     = useState(false);
  const [pw, setPw]             = useState("");
  const [pwError, setPwError]   = useState(false);
  const [view, setView]         = useState<"list" | "add" | "edit">("list");
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [section, setSection]   = useState<"products" | "slides" | "cats">("products");
  const [form, setForm]         = useState<FormState>(emptyForm);
  const [sizeInput, setSizeInput] = useState("");
  const [descChipInput, setDescChipInput] = useState("");
  const [descEmojiInput, setDescEmojiInput] = useState("");
  const [descIconToken, setDescIconToken] = useState("");
  const [saved, setSaved]       = useState(false);
  const [saveError, setSaveError] = useState("");
  const fileRef                 = useRef<HTMLInputElement>(null);
  const cardFileRef             = useRef<HTMLInputElement>(null);
  const catImgRef               = useRef<HTMLInputElement>(null);

  const [slideForm, setSlideForm] = useState<SlideForm | null>(null);
  const [slideError, setSlideError] = useState("");
  const slideFileRef = useRef<HTMLInputElement>(null);

  const [newCatName, setNewCatName] = useState("");
  const [newCatNameEn, setNewCatNameEn] = useState("");
  const [newCatNameHe, setNewCatNameHe] = useState("");
  const [editCat, setEditCat] = useState<{ id: number; name: string; nameEn: string; nameHe: string; image: string | null } | null>(null);
  const [catError, setCatError] = useState("");

  const colorAdderRef = useRef<ColorTypeAdderHandle>(null);
  const typeAdderRef  = useRef<ColorTypeAdderHandle>(null);

  const queryClient = useQueryClient();
  const { data: products } = useListProducts();
  const { data: slides } = useListHeroSlides();
  const { data: cats } = useListCategories();
  const loginMutation  = useAdminLogin();
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();
  const createSlideMutation = useCreateHeroSlide();
  const updateSlideMutation = useUpdateHeroSlide();
  const deleteSlideMutation = useDeleteHeroSlide();
  const reorderSlideMutation = useReorderHeroSlides();
  const createCatMutation = useCreateCategory();
  const updateCatMutation = useUpdateCategory();
  const deleteCatMutation = useDeleteCategory();

  useEffect(() => {
    if (sessionStorage.getItem(TOKEN_KEY)) setAuthed(true);
  }, []);

  useEffect(() => {
    if (cats && cats.length > 0) {
      setForm(f => f.category ? f : { ...f, category: cats[0]!.name });
    }
  }, [cats]);

  // Autosave draft to localStorage while the user is filling the "add" form.
  // SKU is intentionally excluded — it must be unique per product and must never
  // be pre-filled from a cached draft (would cause silent duplicate-key failures).
  useEffect(() => {
    if (view !== "add") return;
    const isEmpty =
      !form.name && !form.nameHe && !form.price && !form.images.length &&
      !form.sizes.length && !form.description.length && !form.colors.length &&
      !form.types.length && !form.tag;
    if (isEmpty) return; // don't overwrite a real draft with a blank form
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { sku: _omit, ...draftWithoutSku } = form;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftWithoutSku));
    } catch { /* quota exceeded — ignore */ }
  }, [form, view]);

  const invalidateProducts = () =>
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
  const invalidateSlides = () =>
    queryClient.invalidateQueries({ queryKey: getListHeroSlidesQueryKey() });
  const invalidateCats = () =>
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setAuthed(false);
  };

  const handleAuthError = (status?: number) => {
    if (status === 401) logout();
  };

  const login = () => {
    if (!pw.trim() || loginMutation.isPending) return;
    loginMutation.mutate(
      { data: { password: pw } },
      {
        onSuccess: (data) => {
          sessionStorage.setItem(TOKEN_KEY, data.token);
          setAuthed(true);
          setPw("");
        },
        onError: () => {
          setPwError(true);
          setTimeout(() => setPwError(false), 1500);
        },
      },
    );
  };

  const addSize = () => {
    const s = sizeInput.trim();
    if (!s) return;
    setForm(f => f.sizes.includes(s) ? f : { ...f, sizes: [...f.sizes, s] });
    setSizeInput("");
  };

  const removeSize = (s: string) =>
    setForm(f => ({ ...f, sizes: f.sizes.filter(x => x !== s) }));

  const addDescChip = () => {
    const emoji = descEmojiInput.trim();
    const text = descChipInput.trim();
    if (!text) return;
    const prefix = descIconToken ? `[${descIconToken}]` : emoji;
    const c = prefix ? `${prefix} ${text}` : text;
    setForm(f => f.description.includes(c) ? f : { ...f, description: [...f.description, c] });
    setDescChipInput("");
    setDescEmojiInput("");
    setDescIconToken("");
  };

  const removeDescChip = (c: string) =>
    setForm(f => ({ ...f, description: f.description.filter(x => x !== c) }));

  const handleImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    files.slice(0, MAX_IMAGES).forEach(async file => {
      const url = await compressImage(file, 1200);
      setForm(f => f.images.length >= MAX_IMAGES ? f : { ...f, images: [...f.images, url] });
    });
    e.target.value = "";
  };

  const removeImage = (idx: number) =>
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));

  const handleCardImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await compressImage(file, 1200);
    setForm(f => ({ ...f, cardImage: url }));
    e.target.value = "";
  };

  const handleCatImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await compressImage(file, 800);
    setEditCat(ec => ec ? { ...ec, image: url } : ec);
    e.target.value = "";
  };

  const toggleSoldOut = (productId: number, size: string, current: string[]) => {
    const next = current.includes(size)
      ? current.filter(s => s !== size)
      : [...current, size];
    updateMutation.mutate(
      { id: productId, data: { soldOutSizes: next } },
      {
        onSuccess: () => invalidateProducts(),
        onError: (err) => handleAuthError(err.status),
      },
    );
  };

  const setDiscount = (productId: number, percent: number | null, color: string | null) => {
    updateMutation.mutate(
      { id: productId, data: { discountPercent: percent, discountColor: color } },
      {
        onSuccess: () => invalidateProducts(),
        onError: (err) => handleAuthError(err.status),
      },
    );
  };

  /* ── hero slide handlers ── */
  const handleSlideImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await compressImage(file, 1920);
    setSlideForm(f => f ? { ...f, image: url } : f);
    e.target.value = "";
  };

  const canSaveSlide = !!(slideForm && slideForm.image && slideForm.textRows.some(r => r.text.trim()));

  const saveSlide = () => {
    if (!slideForm || !canSaveSlide) return;
    setSlideError("");
    const validRows = slideForm.textRows.filter(r => r.text.trim());
    const firstRow = validRows[0];
    const secondRow = validRows[1];
    const data = {
      image: slideForm.image,
      title: firstRow?.text.trim() || "-",
      titleHe: firstRow?.textHe.trim() || null,
      subtitle: secondRow?.text.trim() || null,
      subtitleHe: secondRow?.textHe.trim() || null,
      promoText: slideForm.promoText.trim() || null,
      promoTextHe: slideForm.promoTextHe.trim() || null,
      promoColor: (slideForm.promoText.trim() || slideForm.promoTextHe.trim()) ? slideForm.promoColor : null,
      ctaText: slideForm.ctaText.trim() || null,
      ctaTextHe: slideForm.ctaTextHe.trim() || null,
      category: slideForm.category || null,
      textAlign: (firstRow?.align ?? "right") as "right" | "center" | "left",
      titleSize: (firstRow?.size ?? "md") as "xs" | "sm" | "md" | "lg" | "xl",
      titleFont: (firstRow?.font ?? "default") as "default" | "tajawal" | "cairo" | "lemonada" | "noto",
      textRows: validRows.length > 0 ? JSON.stringify(validRows) : null,
    };
    const opts = {
      onSuccess: () => { invalidateSlides(); setSlideForm(null); },
      onError: (err: { status?: number }) => {
        handleAuthError(err.status);
        setSlideError(err.status === 401 ? "انتهت الجلسة — سجّلي الدخول مجدداً" : "حدث خطأ أثناء الحفظ");
      },
    };
    if (slideForm.id === null) {
      createSlideMutation.mutate({ data }, opts);
    } else {
      updateSlideMutation.mutate({ id: slideForm.id, data }, opts);
    }
  };

  const deleteSlide = (id: number) => {
    deleteSlideMutation.mutate(
      { id },
      {
        onSuccess: () => invalidateSlides(),
        onError: (err) => handleAuthError(err.status),
      },
    );
  };

  const moveSlide = (id: number, dir: "up" | "down") => {
    if (!slides || slides.length < 2) return;
    const idx = slides.findIndex(s => s.id === id);
    if (idx === -1) return;
    if (dir === "up" && idx === 0) return;
    if (dir === "down" && idx === slides.length - 1) return;
    const newOrder = [...slides.map(s => s.id)];
    const swapWith = dir === "up" ? idx - 1 : idx + 1;
    [newOrder[idx], newOrder[swapWith]] = [newOrder[swapWith]!, newOrder[idx]!];
    reorderSlideMutation.mutate(
      { data: { ids: newOrder } },
      {
        onSuccess: () => invalidateSlides(),
        onError: (err) => handleAuthError(err.status),
      },
    );
  };

  /* ── category handlers ── */
  const addCategory = () => {
    const name = newCatName.trim();
    if (!name || createCatMutation.isPending) return;
    setCatError("");
    createCatMutation.mutate(
      { data: { name, nameEn: newCatNameEn.trim() || null, nameHe: newCatNameHe.trim() || null, sortOrder: (cats?.length ?? 0) + 1 } },
      {
        onSuccess: () => { invalidateCats(); setNewCatName(""); setNewCatNameEn(""); setNewCatNameHe(""); },
        onError: (err) => {
          handleAuthError(err.status);
          setCatError((err.data as { error?: string } | null)?.error ?? "حدث خطأ أثناء الإضافة");
        },
      },
    );
  };

  const saveCategory = () => {
    if (!editCat || !editCat.name.trim() || updateCatMutation.isPending) return;
    setCatError("");
    const existing = cats?.find(c => c.id === editCat.id);
    updateCatMutation.mutate(
      {
        id: editCat.id,
        data: {
          name: editCat.name.trim(),
          nameEn: editCat.nameEn.trim() || null,
          nameHe: editCat.nameHe.trim() || null,
          image: editCat.image,
          sortOrder: existing?.sortOrder ?? 0,
        },
      },
      {
        onSuccess: () => { invalidateCats(); invalidateProducts(); setEditCat(null); },
        onError: (err) => {
          handleAuthError(err.status);
          setCatError((err.data as { error?: string } | null)?.error ?? "حدث خطأ أثناء التعديل");
        },
      },
    );
  };

  const moveCategory = (id: number, dir: "up" | "down") => {
    if (!cats || cats.length < 2) return;
    const idx = cats.findIndex(c => c.id === id);
    if (idx < 0) return;
    if (dir === "up" && idx === 0) return;
    if (dir === "down" && idx === cats.length - 1) return;
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    const current = cats[idx]!;
    const swapWith = cats[swapIdx]!;
    const currentOrder = current.sortOrder ?? idx;
    const swapOrder = swapWith.sortOrder ?? swapIdx;
    updateCatMutation.mutate({ id: current.id, data: { name: current.name, nameEn: current.nameEn ?? null, nameHe: current.nameHe ?? null, image: current.image ?? null, sortOrder: swapOrder } }, {
      onSuccess: () => {
        updateCatMutation.mutate({ id: swapWith.id, data: { name: swapWith.name, nameEn: swapWith.nameEn ?? null, nameHe: swapWith.nameHe ?? null, image: swapWith.image ?? null, sortOrder: currentOrder } }, { onSuccess: () => invalidateCats() });
      },
    });
  };

  const deleteCategory = (id: number) => {
    setCatError("");
    deleteCatMutation.mutate(
      { id },
      {
        onSuccess: () => invalidateCats(),
        onError: (err) => {
          handleAuthError(err.status);
          setCatError((err.data as { error?: string } | null)?.error ?? "حدث خطأ أثناء الحذف");
        },
      },
    );
  };

  const canSave = form.name.trim() && form.price && form.category && form.images.length > 0 && form.sizes.length > 0;

  const handleSave = () => {
    colorAdderRef.current?.flush();
    typeAdderRef.current?.flush();
    if (!canSave || createMutation.isPending) return;
    setSaveError("");
    // Client-side uniqueness check: SKU must not already exist in the product list.
    // (The only unique constraint on the products table beyond the primary key is on sku.)
    if (form.sku.trim()) {
      const skuConflict = products?.find(
        p => p.sku && p.sku.trim().toLowerCase() === form.sku.trim().toLowerCase()
      );
      if (skuConflict) {
        setSaveError(`هذا الكود (${form.sku.trim()}) مستخدم بالفعل للمنتج "${skuConflict.name}" — اختاري كوداً مختلفاً أو اتركي الحقل فارغاً`);
        return;
      }
    }
    createMutation.mutate(
      {
        data: {
          name: form.name.trim(),
          nameHe: form.nameHe.trim() || null,
          category: form.category,
          price: Number(form.price),
          tag: form.tag.trim() || null,
          description: form.description.length ? form.description.join("|") : null,
          sizes: form.sizes,
          soldOutSizes: [],
          images: form.images,
          discountPercent: form.discountPercent ? Number(form.discountPercent) : null,
          discountColor: form.discountPercent ? form.discountColor : null,
          imagePosition: form.imagePosition || null,
          imageZoom: form.imageZoom !== 1 ? form.imageZoom : null,
          cardImage: form.cardImage || null,
          colors: form.colors.length ? JSON.stringify(form.colors) : null,
          types: form.types.length ? JSON.stringify(form.types) : null,
          sku: form.sku.trim() || null,
        },
      },
      {
        onSuccess: () => {
          invalidateProducts();
          setSaved(true);
          try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
          setTimeout(() => { setSaved(false); setForm({ ...emptyForm, category: cats?.[0]?.name ?? "" }); setView("list"); }, 900);
        },
        onError: (err) => {
          handleAuthError(err.status);
          handleSaveError(err, setSaveError);
        },
      },
    );
  };

  const startEdit = (prod: { id: number; name: string; nameHe: string | null; category: string; price: number; tag: string | null; description: string | null; sizes: string[]; soldOutSizes: string[]; images: string[]; discountPercent: number | null; discountColor: string | null; imagePosition?: string | null; imageZoom?: number | null; cardImage?: string | null; colors?: string | null; types?: string | null; sku?: string | null }) => {
    setEditingProductId(prod.id);
    setSizeInput("");
    setDescChipInput("");
    setDescEmojiInput("");
    setDescIconToken("");
    setSaved(false);
    setSaveError("");
    const parseJsonField = <T,>(s: string | null | undefined): T[] => {
      if (!s) return [];
      try { return JSON.parse(s) as T[]; } catch { return []; }
    };
    setForm({
      name: prod.name,
      nameHe: prod.nameHe ?? "",
      category: prod.category,
      price: String(prod.price),
      description: (prod.description ?? "").split("|").map(s => s.trim()).filter(Boolean),
      sizes: [...prod.sizes],
      tag: prod.tag ?? "",
      images: [...prod.images],
      discountPercent: prod.discountPercent ? String(prod.discountPercent) : "",
      discountColor: prod.discountColor ?? "#dc2626",
      imagePosition: prod.imagePosition ?? "50% 50%",
      imageZoom: prod.imageZoom ?? 1,
      cardImage: prod.cardImage ?? "",
      colors: parseJsonField<ProductColor>(prod.colors),
      types: parseJsonField<ProductType>(prod.types),
      sku: prod.sku ?? "",
    });
    setView("edit");
  };

  const handleEdit = () => {
    colorAdderRef.current?.flush();
    typeAdderRef.current?.flush();
    if (!canSave || updateMutation.isPending || editingProductId === null) return;
    setSaveError("");
    updateMutation.mutate(
      {
        id: editingProductId,
        data: {
          name: form.name.trim(),
          nameHe: form.nameHe.trim() || null,
          category: form.category,
          price: Number(form.price),
          tag: form.tag.trim() || null,
          description: form.description.length ? form.description.join("|") : null,
          sizes: form.sizes,
          images: form.images,
          discountPercent: form.discountPercent ? Number(form.discountPercent) : null,
          discountColor: form.discountPercent ? form.discountColor : null,
          imagePosition: form.imagePosition || null,
          imageZoom: form.imageZoom !== 1 ? form.imageZoom : null,
          cardImage: form.cardImage || null,
          colors: form.colors.length ? JSON.stringify(form.colors) : null,
          types: form.types.length ? JSON.stringify(form.types) : null,
          sku: form.sku.trim() || null,
        },
      },
      {
        onSuccess: () => {
          invalidateProducts();
          setSaved(true);
          setTimeout(() => { setSaved(false); setEditingProductId(null); setView("list"); }, 900);
        },
        onError: (err) => {
          handleAuthError(err.status);
          handleSaveError(err, setSaveError);
        },
      },
    );
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => invalidateProducts(),
        onError: (err) => handleAuthError(err.status),
      },
    );
  };

  return (
    <div
      className={fullPage
        ? "min-h-dvh bg-background flex justify-center"
        : "fixed inset-0 z-[400] flex items-end md:items-center justify-center"}
      dir="rtl"
    >
      {!fullPage && (
        <motion.div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        />
      )}
      <motion.div
        className={fullPage
          ? "relative w-full md:max-w-2xl bg-background flex flex-col h-dvh overflow-hidden"
          : "relative w-full md:max-w-xl bg-background rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden"}
        initial={fullPage ? { opacity: 0 } : { y: "100%", opacity: 0 }}
        animate={fullPage ? { opacity: 1 } : { y: 0, opacity: 1 }}
        exit={fullPage ? { opacity: 0 } : { y: "100%", opacity: 0 }}
        transition={fullPage ? { duration: 0.2 } : { type: "spring", damping: 28, stiffness: 260 }}
        data-testid="admin-panel"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-secondary" />
            <h2 className="font-serif text-lg font-semibold text-primary">
              {authed ? "إدارة المنتجات" : "تسجيل الدخول"}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {authed && (
              <button
                onClick={logout}
                className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                title="تسجيل الخروج"
                data-testid="btn-admin-logout"
              >
                <LogOut className="w-4 h-4 text-foreground/40" />
              </button>
            )}
            <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors">
              <X className="w-4 h-4 text-foreground/50" />
            </button>
          </div>
        </div>

        {/* ── NOT AUTHED: password gate ── */}
        {!authed && (
          <div className="flex flex-col items-center gap-5 px-8 py-10">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <p className="text-foreground/50 text-sm text-center">أدخل كلمة مرور الإدارة</p>
            <input
              type="password"
              placeholder="كلمة المرور"
              value={pw}
              onChange={e => setPw(e.target.value)}
              onKeyDown={e => e.key === "Enter" && login()}
              className={`w-full border rounded-xl px-4 py-3 text-center text-lg outline-none focus:ring-2 transition-all ${
                pwError ? "border-red-400 ring-red-200 bg-red-50" : "border-border focus:ring-primary/20 focus:border-primary"
              }`}
              data-testid="input-admin-pw"
            />
            {pwError && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-sm -mt-2">
                كلمة المرور غير صحيحة
              </motion.p>
            )}
            <button
              onClick={login}
              disabled={loginMutation.isPending}
              className="w-full bg-primary text-primary-foreground py-3 rounded-2xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60"
              data-testid="btn-admin-login"
            >
              {loginMutation.isPending ? "جاري التحقق..." : "دخول"}
            </button>
          </div>
        )}

        {/* ── AUTHED: product management ── */}
        {authed && (
          <>
            {/* Section tabs */}
            <div className="flex border-b border-border/40 shrink-0">
              <button
                onClick={() => setSection("products")}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${section === "products" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
                data-testid="tab-products"
              >
                <Package className="w-3.5 h-3.5" />
                المنتجات ({products?.length ?? 0})
              </button>
              <button
                onClick={() => setSection("slides")}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${section === "slides" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
                data-testid="tab-slides"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                الواجهة
              </button>
              <button
                onClick={() => setSection("cats")}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${section === "cats" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
                data-testid="tab-categories"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                الأقسام
              </button>
            </div>

            {/* Products sub-nav */}
            {section === "products" && (
              <div className="flex border-b border-border/40 shrink-0">
                <button
                  onClick={() => { setView("list"); setEditingProductId(null); }}
                  className={`flex-1 py-2.5 text-xs font-medium transition-colors ${view === "list" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
                >
                  قائمة المنتجات
                </button>
                <button
                  onClick={() => {
                    // Restore autosaved draft if one exists
                    let restored = false;
                    try {
                      const raw = localStorage.getItem(DRAFT_KEY);
                      if (raw) {
                        const draft: FormState = JSON.parse(raw);
                        if (draft.name || draft.images.length || draft.sizes.length) {
                          // Always reset sku on restore — even if an old draft has one cached,
                          // pre-filling it risks a duplicate-key error on save.
                          setForm({ ...emptyForm, ...draft, sku: "", category: draft.category || (cats?.[0]?.name ?? "") });
                          restored = true;
                        }
                      }
                    } catch { /* ignore */ }
                    if (!restored) setForm({ ...emptyForm, category: cats?.[0]?.name ?? "" });
                    setSizeInput(""); setDescChipInput(""); setDescEmojiInput(""); setDescIconToken("");
                    setEditingProductId(null); setSaved(false); setSaveError(""); setView("add");
                  }}
                  className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${view === "add" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  إضافة منتج
                </button>
              </div>
            )}

            <div className="overflow-y-auto flex-1">

              {/* LIST VIEW */}
              {section === "products" && view === "list" && (
                <div className="py-3">
                  {!products || products.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-14 text-foreground/30">
                      <Package className="w-12 h-12" strokeWidth={1} />
                      <p className="text-sm">لا توجد منتجات مضافة بعد</p>
                      <button onClick={() => setView("add")} className="text-xs text-secondary underline underline-offset-2 font-medium">
                        أضف أول منتج
                      </button>
                    </div>
                  ) : (() => {
                    // Build ordered category groups following the cats tab order,
                    // then append an "uncategorised" bucket at the end.
                    const catNames = (cats ?? []).map(c => c.name);
                    const grouped = new Map<string, typeof products>();
                    for (const name of catNames) grouped.set(name, []);
                    const uncategorised: typeof products = [];
                    for (const prod of products) {
                      if (prod.category && grouped.has(prod.category)) {
                        grouped.get(prod.category)!.push(prod);
                      } else {
                        uncategorised.push(prod);
                      }
                    }
                    const renderRow = (prod: typeof products[number]) => (
                      <div key={prod.id} className="px-4 py-3 border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted shrink-0 relative">
                            <img src={prod.images[0]} alt={prod.name} className="w-full h-full object-cover" />
                            {prod.images.length > 1 && (
                              <span className="absolute bottom-0.5 left-0.5 bg-black/60 text-white text-[9px] px-1 rounded">
                                {prod.images.length}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-serif text-sm font-semibold text-primary truncate">{prod.name}</p>
                            <p className="text-xs text-foreground/40 font-sans">{prod.category} • ₪{prod.price}</p>
                            {prod.sku && (
                              <p className="text-[10px] font-mono text-foreground/35 mt-0.5">{prod.sku}</p>
                            )}
                          </div>
                          <button
                            onClick={() => startEdit(prod)}
                            className="w-8 h-8 rounded-full hover:bg-primary/10 text-foreground/25 hover:text-primary flex items-center justify-center transition-colors shrink-0"
                            data-testid={`edit-product-${prod.id}`}
                            title="تعديل المنتج"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(prod.id)}
                            disabled={deleteMutation.isPending}
                            className="w-8 h-8 rounded-full hover:bg-red-50 text-foreground/25 hover:text-red-500 flex items-center justify-center transition-colors shrink-0 disabled:opacity-40"
                            data-testid={`delete-custom-${prod.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {/* Sold-out toggles */}
                        {prod.sizes.length > 0 && (
                          <div className="mt-2 pr-[68px]">
                            <p className="text-[10px] text-foreground/35 mb-1">اضغطي على مقاس لتحديده كنافد:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {prod.sizes.map(s => {
                                const isOut = prod.soldOutSizes.includes(s);
                                return (
                                  <button
                                    key={s}
                                    onClick={() => toggleSoldOut(prod.id, s, prod.soldOutSizes)}
                                    disabled={updateMutation.isPending}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition-all disabled:opacity-50 ${
                                      isOut
                                        ? "bg-red-50 text-red-500 border-red-300 line-through"
                                        : "bg-card text-foreground/60 border-border/60 hover:border-red-300"
                                    }`}
                                    data-testid={`soldout-${prod.id}-${s}`}
                                  >
                                    {s}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        <RowDiscountEditor
                          key={`disc-${prod.id}-${prod.discountPercent ?? "none"}`}
                          productId={prod.id}
                          price={prod.price}
                          discountPercent={prod.discountPercent}
                          discountColor={prod.discountColor}
                          pending={updateMutation.isPending}
                          onSet={(percent, color) => setDiscount(prod.id, percent, color)}
                        />
                      </div>
                    );
                    const renderGroup = (label: string, items: typeof products) => {
                      if (items.length === 0) return null;
                      return (
                        <div key={label}>
                          <div className="sticky top-0 z-10 px-4 py-2 bg-muted/80 backdrop-blur-sm border-b border-border/40 flex items-baseline gap-2">
                            <span className="font-serif text-sm font-bold text-primary">{label}</span>
                            <span className="text-[11px] text-foreground/40 font-sans">({items.length})</span>
                          </div>
                          {items.map(renderRow)}
                        </div>
                      );
                    };
                    return (
                      <>
                        {catNames.map(name => renderGroup(name, grouped.get(name)!))}
                        {renderGroup("بدون قسم", uncategorised)}
                      </>
                    );
                  })()}
                </div>
              )}

              {/* ADD FORM */}
              {section === "products" && (view === "add" || view === "edit") && (
                <div className="px-5 py-5 space-y-4">

                  {/* Card image (thumbnail shown on product grid) */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">
                      صورة الكارت (ما يراه العميل من الخارج) *
                    </label>
                    <input ref={cardFileRef} type="file" accept="image/*" onChange={handleCardImage} className="hidden" />
                    {form.cardImage ? (
                      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-muted max-w-[140px]">
                        <img src={form.cardImage} alt="" className="w-full h-full object-cover" />
                        <button
                          onClick={() => setForm(f => ({ ...f, cardImage: "" }))}
                          className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-red-500 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => cardFileRef.current?.click()}
                          className="absolute bottom-1 right-1 text-[9px] bg-black/50 text-white px-2 py-0.5 rounded-full hover:bg-black/70 transition-colors"
                        >
                          تغيير
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => cardFileRef.current?.click()}
                        className="aspect-[3/4] w-[140px] rounded-xl border-2 border-dashed border-border hover:border-secondary/60 transition-colors flex flex-col items-center justify-center gap-1 bg-muted/30"
                      >
                        <Upload className="w-6 h-6 text-foreground/25" />
                        <span className="text-[10px] text-foreground/40">رفع صورة الكارت</span>
                      </button>
                    )}
                  </div>

                  {/* Quick-view gallery images */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">
                      صور المنتج من الداخل (عند الضغط) * <span className="normal-case text-foreground/30">(حتى {MAX_IMAGES} صور)</span>
                    </label>
                    <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleImages} className="hidden" data-testid="input-image" />
                    <div className="grid grid-cols-3 gap-2">
                      {form.images.map((img, i) => (
                        <div key={i} className={`relative aspect-square rounded-xl overflow-hidden bg-muted group ring-2 transition-all ${i === 0 ? "ring-primary" : "ring-transparent"}`}>
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          {i === 0 ? (
                            <span className="absolute bottom-1 right-1 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                              رئيسية
                            </span>
                          ) : (
                            <button
                              onClick={() => setForm(f => {
                                const imgs = [...f.images];
                                const [picked] = imgs.splice(i, 1);
                                imgs.unshift(picked);
                                return { ...f, images: imgs };
                              })}
                              className="absolute bottom-1 right-1 text-[9px] bg-black/50 text-white px-1.5 py-0.5 rounded-full hover:bg-primary transition-colors"
                              title="اجعلها الصورة الرئيسية"
                            >
                              اختر
                            </button>
                          )}
                          <button
                            onClick={() => removeImage(i)}
                            className="absolute top-1 left-1 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-red-500 transition-colors"
                            data-testid={`remove-image-${i}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {form.images.length < MAX_IMAGES && (
                        <button
                          onClick={() => fileRef.current?.click()}
                          className="aspect-square rounded-xl border-2 border-dashed border-border hover:border-secondary/60 transition-colors flex flex-col items-center justify-center gap-1 bg-muted/30"
                          data-testid="btn-upload-image"
                        >
                          <Upload className="w-6 h-6 text-foreground/25" />
                          <span className="text-[10px] text-foreground/40">إضافة صورة</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Focus point picker — shown when at least one image exists */}
                  {form.images.length > 0 && (
                    <div className="rounded-2xl border border-border/50 bg-muted/20 p-4">
                      <FocusPointPicker
                        src={form.images[0]}
                        value={form.imagePosition}
                        onChange={pos => setForm(f => ({ ...f, imagePosition: pos }))}
                        zoom={form.imageZoom}
                        onZoomChange={z => setForm(f => ({ ...f, imageZoom: z }))}
                      />
                    </div>
                  )}

                  {/* SKU */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">كود المنتج (SKU)</label>
                    <div className="flex gap-2">
                      <input
                        type="text" placeholder="مثال: IK-001"
                        value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value.toUpperCase() }))}
                        className="flex-1 border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card font-mono tracking-wider"
                        data-testid="input-product-sku"
                      />
                      {form.sku ? (
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, sku: "" }))}
                          className="shrink-0 px-3 h-[46px] rounded-xl border border-border text-xs text-foreground/40 hover:border-red-300 hover:text-red-400 transition-colors"
                        >مسح</button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, sku: `IK-${Math.random().toString(36).slice(2,5).toUpperCase()}` }))}
                          className="shrink-0 px-3 h-[46px] rounded-xl border border-border text-xs text-foreground/50 hover:border-primary/40 hover:text-primary transition-colors"
                        >توليد</button>
                      )}
                    </div>
                    <p className="text-[10px] text-foreground/30 mt-1">اكتبي كوداً خاصاً أو اضغطي "توليد" للحصول على كود تلقائي</p>
                  </div>

                  {/* Name */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">اسم المنتج *</label>
                    <input
                      type="text" placeholder="مثال: طقم مولود أبيض دانتيل"
                      value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-product-name"
                    />
                  </div>

                  {/* Hebrew name */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">الاسم بالعبرية (اختياري)</label>
                    <input
                      type="text" placeholder="שם המוצר בעברית"
                      value={form.nameHe} onChange={e => setForm(f => ({ ...f, nameHe: e.target.value }))}
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-product-name-he"
                    />
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">القسم</label>
                    <select
                      value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="select-category"
                    >
                      {(cats ?? []).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>

                  {/* Price + Tag row */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">السعر ₪ *</label>
                      <input
                        type="number" placeholder="99"
                        value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                        className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="input-price"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">بادج (اختياري)</label>
                      <input
                        type="text" placeholder="جديد / مميز"
                        value={form.tag} onChange={e => setForm(f => ({ ...f, tag: e.target.value }))}
                        className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="input-tag"
                      />
                    </div>
                  </div>

                  {/* Discount */}
                  <div className="border border-border/60 rounded-xl p-3.5 bg-muted/20">
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">خصم % (اختياري)</label>
                    <input
                      type="number" placeholder="مثال: 20" min={1} max={99}
                      value={form.discountPercent}
                      onChange={e => setForm(f => ({ ...f, discountPercent: e.target.value }))}
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-discount"
                    />
                    {form.discountPercent && (
                      <div className="mt-2.5">
                        <p className="text-[10px] text-foreground/40 mb-1.5">لون شارة الخصم:</p>
                        <div className="flex gap-2 flex-wrap">
                          {PROMO_COLORS.map(c => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => setForm(f => ({ ...f, discountColor: c.hex }))}
                              className={`w-7 h-7 rounded-full border-2 transition-all ${
                                form.discountColor === c.hex ? "border-primary scale-110" : "border-transparent opacity-70"
                              }`}
                              style={{ backgroundColor: c.hex }}
                              title={c.label}
                              data-testid={`discount-color-${c.hex}`}
                            />
                          ))}
                        </div>
                        {form.price && Number(form.discountPercent) >= 1 && Number(form.discountPercent) <= 99 && (
                          <p className="text-[11px] text-foreground/50 mt-2">
                            السعر بعد الخصم:{" "}
                            <span className="font-bold" style={{ color: form.discountColor }}>
                              ₪{Math.round((Number(form.price) * (100 - Number(form.discountPercent))) / 100)}
                            </span>{" "}
                            <span className="line-through">₪{form.price}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Description tags */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">
                      وصف المنتج — تگات
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {Object.entries(TAG_ICONS).map(([token, Icon]) => (
                        <button
                          key={token}
                          type="button"
                          onClick={() => { setDescIconToken(t => t === token ? "" : token); setDescEmojiInput(""); }}
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                            descIconToken === token
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border text-foreground/50 hover:border-primary/40 hover:text-primary"
                          }`}
                          aria-label={token}
                          data-testid={`btn-tag-icon-${token}`}
                        >
                          <Icon className="w-4.5 h-4.5" strokeWidth={1.5} style={{ width: 18, height: 18 }} />
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="😊"
                        value={descEmojiInput}
                        onChange={e => { setDescEmojiInput(e.target.value); if (e.target.value) setDescIconToken(""); }}
                        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addDescChip(); } }}
                        className="w-14 text-center border border-border rounded-xl px-2 py-2.5 text-lg outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card shrink-0"
                        aria-label="إيموجي"
                        maxLength={4}
                      />
                      <input
                        type="text"
                        placeholder="مثال: قطن ١٠٠٪"
                        value={descChipInput}
                        onChange={e => setDescChipInput(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addDescChip(); } }}
                        className="flex-1 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="input-desc-chip"
                      />
                      <button
                        onClick={addDescChip}
                        disabled={!descChipInput.trim()}
                        className="px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
                        data-testid="btn-add-desc-chip"
                      >
                        إضافة
                      </button>
                    </div>
                    {form.description.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-0 gap-y-2 mt-3 text-sm" style={{ color: "hsl(220 20% 32%)" }}>
                        {form.description.map((tag, i, arr) => {
                          const { icon: Icon, text } = parseTag(tag);
                          return (
                            <span key={tag} className="inline-flex items-center">
                              <span className="inline-flex items-center gap-1.5">
                                {Icon && <Icon style={{ width: "1.15em", height: "1.15em", flexShrink: 0 }} strokeWidth={1.5} />}
                                <span className="font-serif">{text}</span>
                                <button
                                  onClick={() => removeDescChip(tag)}
                                  className="text-foreground/30 hover:text-red-500 transition-colors leading-none text-xs ms-0.5"
                                  aria-label="حذف"
                                >
                                  ×
                                </button>
                              </span>
                              {i < arr.length - 1 && (
                                <span className="mx-2 select-none font-light" style={{ color: "hsl(220 15% 70%)" }}>|</span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Sizes — manual entry */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">
                      المقاسات المتاحة *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text" placeholder="مثال: 0-3 أشهر أو S أو 62"
                        value={sizeInput}
                        onChange={e => setSizeInput(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSize(); } }}
                        className="flex-1 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="input-size"
                      />
                      <button
                        onClick={addSize}
                        disabled={!sizeInput.trim()}
                        className="px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
                        data-testid="btn-add-size"
                      >
                        إضافة
                      </button>
                    </div>
                    {form.sizes.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        {form.sizes.map(s => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-primary/10 text-primary border border-primary/20"
                          >
                            {s}
                            <button onClick={() => removeSize(s)} className="hover:text-red-500 transition-colors" data-testid={`remove-size-${s}`}>
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-foreground/30 mt-1.5">اكتبي كل مقاس واضغطي "إضافة" — يجب إضافة مقاس واحد على الأقل</p>
                  </div>

                  {/* ── COLORS ── */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">الألوان المتاحة</label>
                    {form.colors.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {form.colors.map((c, i) => (
                          <div key={i} className="flex items-center gap-1.5 pl-2.5 pr-1 py-1.5 rounded-xl text-xs font-medium bg-card border border-border">
                            <span className="w-4 h-4 rounded-full border border-border/50 shrink-0" style={{ backgroundColor: c.hex }} />
                            <span className="text-foreground/80">{c.name}{c.nameHe ? ` / ${c.nameHe}` : ""}</span>
                            <button onClick={() => setForm(f => ({ ...f, colors: f.colors.filter((_, j) => j !== i) }))} className="text-foreground/30 hover:text-red-500 transition-colors ms-0.5" data-testid={`remove-color-${i}`}><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    <ColorTypeAdder
                      ref={colorAdderRef}
                      onAdd={(entry) => setForm(f => ({ ...f, colors: [...f.colors, entry as ProductColor] }))}
                      withHex
                      placeholder="اسم اللون بالعربية (مثال: أزرق)"
                      placeholderHe="שם הצבע בעברית (אופציונלי)"
                      addLabel="+ لون"
                    />
                    <p className="text-[10px] text-foreground/30 mt-1.5">اتركي فارغاً إذا كان المنتج بلون واحد فقط</p>
                  </div>

                  {/* ── TYPES ── */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">الأنواع / القطع</label>
                    {form.types.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {form.types.map((tp, i) => (
                          <div key={i} className="flex items-center gap-1.5 pl-2.5 pr-1 py-1.5 rounded-xl text-xs font-medium bg-card border border-border">
                            <span className="text-foreground/80">{tp.name}{tp.nameHe ? ` / ${tp.nameHe}` : ""}</span>
                            <button onClick={() => setForm(f => ({ ...f, types: f.types.filter((_, j) => j !== i) }))} className="text-foreground/30 hover:text-red-500 transition-colors ms-0.5" data-testid={`remove-type-${i}`}><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    <ColorTypeAdder
                      ref={typeAdderRef}
                      onAdd={(entry) => setForm(f => ({ ...f, types: [...f.types, { name: entry.name, nameHe: entry.nameHe }] }))}
                      withHex={false}
                      placeholder="اسم النوع بالعربية (مثال: بنطلون)"
                      placeholderHe="שם הסוג בעברית (אופציונלי)"
                      addLabel="+ نوع"
                    />
                    <p className="text-[10px] text-foreground/30 mt-1.5">مثال: بنطلون — بودي سوت — قبعة</p>
                  </div>
                </div>
              )}

              {/* ── HERO SLIDES SECTION ── */}
              {section === "slides" && !slideForm && (
                <div className="py-3">
                  <div className="px-5 pb-2">
                    <button
                      onClick={() => { setSlideError(""); setSlideForm(emptySlide); }}
                      className="w-full py-3 rounded-2xl border-2 border-dashed border-primary/40 text-primary text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/5 transition-colors"
                      data-testid="btn-add-slide"
                    >
                      <Plus className="w-4 h-4" />
                      إضافة شريحة جديدة
                    </button>
                  </div>
                  {(!slides || slides.length === 0) ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-foreground/30">
                      <ImageIcon className="w-12 h-12" strokeWidth={1} />
                      <p className="text-sm">لا توجد شرائح — تُعرض الشرائح الافتراضية في الموقع</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border/30">
                      {slides.map((s, idx) => (
                        <div key={s.id} className="flex items-center gap-2 px-5 py-3" data-testid={`slide-row-${s.id}`}>
                          {/* Reorder arrows */}
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              onClick={() => moveSlide(s.id, "up")}
                              disabled={idx === 0 || reorderSlideMutation.isPending}
                              className="p-0.5 rounded text-foreground/30 hover:text-primary disabled:opacity-20 transition-colors"
                              title="تحريك لأعلى"
                              data-testid={`btn-slide-up-${s.id}`}
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => moveSlide(s.id, "down")}
                              disabled={idx === slides.length - 1 || reorderSlideMutation.isPending}
                              className="p-0.5 rounded text-foreground/30 hover:text-primary disabled:opacity-20 transition-colors"
                              title="تحريك لأسفل"
                              data-testid={`btn-slide-down-${s.id}`}
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="w-14 h-10 rounded-lg overflow-hidden bg-muted shrink-0">
                            <img src={s.image} alt={s.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{s.title}</p>
                            {s.promoText && (
                              <span
                                className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-white text-[10px] font-bold"
                                style={{ backgroundColor: s.promoColor || "#dc2626" }}
                              >
                                {s.promoText}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              setSlideError("");
                              const existingRows: TextRow[] = s.textRows
                                ? (() => { try { return JSON.parse(s.textRows) as TextRow[]; } catch { return []; } })()
                                : [
                                    { text: s.title, textHe: s.titleHe ?? "", align: (s.textAlign as "right"|"center"|"left") ?? "right", font: (s.titleFont as TextRow["font"]) ?? "default", size: (s.titleSize as TextRow["size"]) ?? "md" },
                                    ...(s.subtitle ? [{ text: s.subtitle, textHe: s.subtitleHe ?? "", align: (s.textAlign as "right"|"center"|"left") ?? "right", font: "default" as const, size: "sm" as const }] : []),
                                  ];
                              setSlideForm({
                                id: s.id,
                                image: s.image,
                                textRows: existingRows.length > 0 ? existingRows : [{ ...EMPTY_ROW }],
                                promoText: s.promoText ?? "",
                                promoTextHe: s.promoTextHe ?? "",
                                promoColor: s.promoColor ?? "#dc2626",
                                ctaText: s.ctaText ?? "",
                                ctaTextHe: s.ctaTextHe ?? "",
                                category: s.category ?? "",
                              });
                            }}
                            className="p-2 rounded-lg text-foreground/40 hover:text-primary hover:bg-primary/5 transition-colors shrink-0"
                            data-testid={`btn-edit-slide-${s.id}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteSlide(s.id)}
                            className="p-2 rounded-lg text-foreground/40 hover:text-red-500 hover:bg-red-500/5 transition-colors shrink-0"
                            data-testid={`btn-delete-slide-${s.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── SLIDE FORM ── */}
              {section === "slides" && slideForm && (
                <div className="px-5 py-5 space-y-4">
                  <button
                    onClick={() => setSlideForm(null)}
                    className="text-xs text-foreground/50 hover:text-foreground/80 transition-colors"
                    data-testid="btn-back-slides"
                  >
                    → رجوع للقائمة
                  </button>

                  {/* Image */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">صورة الشريحة *</label>
                    {slideForm.image ? (
                      <div className="relative rounded-2xl overflow-hidden">
                        <img src={slideForm.image} alt="" className="w-full h-40 object-cover" />
                        <button
                          onClick={() => slideFileRef.current?.click()}
                          className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5"
                        >
                          <Upload className="w-3 h-3" />
                          تغيير الصورة
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => slideFileRef.current?.click()}
                        className="w-full h-40 rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-foreground/40 hover:border-primary/40 hover:text-primary transition-colors"
                        data-testid="btn-upload-slide-image"
                      >
                        <Upload className="w-6 h-6" />
                        <span className="text-xs">اضغطي لرفع صورة</span>
                      </button>
                    )}
                    <input ref={slideFileRef} type="file" accept="image/*" className="hidden" onChange={handleSlideImage} />
                  </div>

                  {/* Live preview */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">معاينة مباشرة</label>
                    <SlidePreview form={slideForm} />
                  </div>

                  {/* Text rows editor */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold text-foreground/50 uppercase tracking-widest">سطور النص *</label>
                      <button
                        type="button"
                        onClick={() => setSlideForm(f => f ? { ...f, textRows: [...f.textRows, { ...EMPTY_ROW }] } : f)}
                        className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-semibold px-2 py-1 rounded-lg hover:bg-primary/8 transition-colors"
                      >
                        <span className="text-base leading-none">+</span> إضافة سطر
                      </button>
                    </div>
                    {slideForm.textRows.map((row, ri) => (
                      <div key={ri} className="border border-border rounded-2xl p-3 mb-2 space-y-2 bg-card/50">
                        {/* Row header */}
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-foreground/35 font-mono">سطر {ri + 1}</span>
                          <div className="flex items-center gap-0.5">
                            {ri > 0 && (
                              <button type="button" onClick={() => setSlideForm(f => { if (!f) return f; const rows = [...f.textRows]; [rows[ri-1], rows[ri]] = [rows[ri], rows[ri-1]]; return { ...f, textRows: rows }; })}
                                className="w-6 h-6 flex items-center justify-center rounded text-foreground/30 hover:text-foreground/60 hover:bg-muted transition-colors text-xs">↑</button>
                            )}
                            {ri < slideForm.textRows.length - 1 && (
                              <button type="button" onClick={() => setSlideForm(f => { if (!f) return f; const rows = [...f.textRows]; [rows[ri], rows[ri+1]] = [rows[ri+1], rows[ri]]; return { ...f, textRows: rows }; })}
                                className="w-6 h-6 flex items-center justify-center rounded text-foreground/30 hover:text-foreground/60 hover:bg-muted transition-colors text-xs">↓</button>
                            )}
                            {slideForm.textRows.length > 1 && (
                              <button type="button" onClick={() => setSlideForm(f => f ? { ...f, textRows: f.textRows.filter((_, j) => j !== ri) } : f)}
                                className="w-6 h-6 flex items-center justify-center rounded text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors text-sm font-bold">×</button>
                            )}
                          </div>
                        </div>
                        {/* Text inputs */}
                        <input
                          value={row.text}
                          onChange={e => setSlideForm(f => { if (!f) return f; const rows = f.textRows.map((r, j) => j === ri ? { ...r, text: e.target.value } : r); return { ...f, textRows: rows }; })}
                          placeholder={`نص السطر ${ri + 1} بالعربية`}
                          className="w-full border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background"
                          data-testid={`input-row-${ri}-text`}
                        />
                        <input
                          value={row.textHe}
                          onChange={e => setSlideForm(f => { if (!f) return f; const rows = f.textRows.map((r, j) => j === ri ? { ...r, textHe: e.target.value } : r); return { ...f, textRows: rows }; })}
                          placeholder="גרסה עברית (אופציונלי)"
                          className="w-full border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background"
                          data-testid={`input-row-${ri}-text-he`}
                        />
                        {/* Align + Size in one row */}
                        <div className="flex gap-2 items-center">
                          <div className="flex gap-1 shrink-0">
                            {(["right","center","left"] as const).map(a => (
                              <button key={a} type="button"
                                onClick={() => setSlideForm(f => { if (!f) return f; const rows = f.textRows.map((r, j) => j === ri ? { ...r, align: a } : r); return { ...f, textRows: rows }; })}
                                title={a === "right" ? "يمين" : a === "center" ? "وسط" : "يسار"}
                                className={`w-8 h-8 rounded-lg text-sm border transition-all ${row.align === a ? "bg-primary text-primary-foreground border-primary" : "border-border text-foreground/50 hover:border-primary/40"}`}
                              >{a === "right" ? "⇤" : a === "center" ? "⇔" : "⇥"}</button>
                            ))}
                          </div>
                          <div className="flex gap-1 flex-1">
                            {(["xs","sm","md","lg","xl"] as const).map(sz => (
                              <button key={sz} type="button"
                                onClick={() => setSlideForm(f => { if (!f) return f; const rows = f.textRows.map((r, j) => j === ri ? { ...r, size: sz } : r); return { ...f, textRows: rows }; })}
                                className={`flex-1 h-8 rounded-lg text-xs border font-bold transition-all ${row.size === sz ? "bg-primary text-primary-foreground border-primary" : "border-border text-foreground/50 hover:border-primary/40"}`}
                              >{sz === "xs" ? "XS" : sz === "sm" ? "S" : sz === "md" ? "M" : sz === "lg" ? "L" : "XL"}</button>
                            ))}
                          </div>
                        </div>
                        {/* Font */}
                        <select
                          value={row.font}
                          onChange={e => setSlideForm(f => { if (!f) return f; const rows = f.textRows.map((r, j) => j === ri ? { ...r, font: e.target.value as TextRow["font"] } : r); return { ...f, textRows: rows }; })}
                          className="w-full border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-background"
                          style={{ fontFamily: SLIDE_FONT_MAP[row.font] }}
                          data-testid={`select-row-${ri}-font`}
                        >
                          <option value="default" style={{ fontFamily: "Amiri, serif" }}>أميري — كلاسيكي أنيق</option>
                          <option value="tajawal" style={{ fontFamily: "Tajawal, sans-serif" }}>تجوال — عصري نظيف</option>
                          <option value="cairo" style={{ fontFamily: "Cairo, sans-serif" }}>كايرو — بولد حديث</option>
                          <option value="lemonada" style={{ fontFamily: "Lemonada, cursive" }}>ليمونادة — مرح دائري</option>
                          <option value="noto" style={{ fontFamily: "Noto Naskh Arabic, serif" }}>نوتو — قرائي تقليدي</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  {/* Promo text + color */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">نص العرض / الخصم</label>
                    <input
                      value={slideForm.promoText}
                      onChange={e => setSlideForm(f => f ? { ...f, promoText: e.target.value } : f)}
                      placeholder="مثال: خصم 30% على كل الأطقم 🔥"
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-slide-promo"
                    />
                    <input
                      value={slideForm.promoTextHe}
                      onChange={e => setSlideForm(f => f ? { ...f, promoTextHe: e.target.value } : f)}
                      placeholder="טקסט המבצע בעברית (اختياري)"
                      className="mt-2 w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-slide-promo-he"
                    />
                    {(slideForm.promoText.trim() || slideForm.promoTextHe.trim()) && (
                      <div className="mt-2.5">
                        <p className="text-[10px] text-foreground/40 mb-1.5">لون الشارة:</p>
                        <div className="flex gap-2 flex-wrap">
                          {PROMO_COLORS.map(c => (
                            <button
                              key={c.hex}
                              onClick={() => setSlideForm(f => f ? { ...f, promoColor: c.hex } : f)}
                              className={`w-8 h-8 rounded-full transition-all ${slideForm.promoColor === c.hex ? "ring-2 ring-offset-2 ring-primary scale-110" : "hover:scale-105"}`}
                              style={{ backgroundColor: c.hex }}
                              title={c.label}
                              data-testid={`promo-color-${c.hex.slice(1)}`}
                            />
                          ))}
                        </div>
                        <div className="mt-2.5">
                          <span
                            className="inline-block px-4 py-1.5 rounded-full text-white font-bold text-sm animate-pulse"
                            style={{ backgroundColor: slideForm.promoColor }}
                          >
                            {slideForm.promoText || slideForm.promoTextHe}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CTA */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">نص الزر</label>
                      <input
                        value={slideForm.ctaText}
                        onChange={e => setSlideForm(f => f ? { ...f, ctaText: e.target.value } : f)}
                        placeholder="تسوقي الآن"
                        className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="input-slide-cta"
                      />
                      <input
                        value={slideForm.ctaTextHe}
                        onChange={e => setSlideForm(f => f ? { ...f, ctaTextHe: e.target.value } : f)}
                        placeholder="טקסט הכפתור בעברית"
                        className="mt-2 w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="input-slide-cta-he"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">يفتح قسم</label>
                      <select
                        value={slideForm.category}
                        onChange={e => setSlideForm(f => f ? { ...f, category: e.target.value } : f)}
                        className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                        data-testid="select-slide-category"
                      >
                        <option value="">بدون زر</option>
                        <option value="الكل">كل المنتجات</option>
                        {(cats ?? []).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                      </select>
                    </div>
                  </div>

                  {slideError && <p className="text-center text-sm text-red-500">{slideError}</p>}

                  <button
                    onClick={saveSlide}
                    disabled={!canSaveSlide || createSlideMutation.isPending || updateSlideMutation.isPending}
                    className="w-full py-4 rounded-2xl font-bold text-base bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-md transition-all"
                    data-testid="btn-save-slide"
                  >
                    {(createSlideMutation.isPending || updateSlideMutation.isPending) ? "جاري الحفظ..." : slideForm.id === null ? "إضافة الشريحة" : "حفظ التعديلات"}
                  </button>
                  <p className="text-center text-xs text-foreground/30">المطلوب: صورة + سطر نص واحد على الأقل</p>
                </div>
              )}

              {/* ── CATEGORIES SECTION ── */}
              {section === "cats" && (
                <div className="px-5 py-5 space-y-4">
                  {/* Add new */}
                  <div className="border border-border rounded-2xl p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-foreground/50 uppercase tracking-widest">إضافة قسم جديد</p>
                    <input
                      value={newCatName}
                      onChange={e => setNewCatName(e.target.value)}
                      placeholder="اسم القسم بالعربية *"
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-new-cat-name"
                    />
                    <input
                      value={newCatNameEn}
                      onChange={e => setNewCatNameEn(e.target.value)}
                      placeholder="الاسم بالإنجليزية (اختياري)"
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      dir="ltr"
                      data-testid="input-new-cat-name-en"
                    />
                    <input
                      value={newCatNameHe}
                      onChange={e => setNewCatNameHe(e.target.value)}
                      placeholder="השם בעברית (اختياري)"
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="input-new-cat-name-he"
                    />
                    <button
                      onClick={addCategory}
                      disabled={!newCatName.trim() || createCatMutation.isPending}
                      className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex items-center justify-center gap-1.5"
                      data-testid="btn-add-category"
                    >
                      <Plus className="w-4 h-4" />
                      {createCatMutation.isPending ? "جاري الإضافة..." : "إضافة القسم"}
                    </button>
                  </div>

                  {catError && <p className="text-center text-sm text-red-500">{catError}</p>}

                  {/* List */}
                  <div className="divide-y divide-border/30 border border-border/40 rounded-2xl overflow-hidden">
                    {(cats ?? []).map(c => (
                      <div key={c.id} className="px-4 py-3" data-testid={`cat-row-${c.id}`}>
                        {/* hidden file input — one per panel, shared */}
                        {editCat?.id === c.id && (
                          <input ref={catImgRef} type="file" accept="image/*" onChange={handleCatImage} className="hidden" data-testid={`input-cat-img-${c.id}`} />
                        )}
                        {editCat?.id === c.id ? (
                          <div className="space-y-3">
                            {/* Cover image upload */}
                            <div>
                              <p className="text-[10px] font-semibold text-foreground/40 uppercase tracking-widest mb-1.5">صورة الغلاف في صفحة التشكيلات</p>
                              {editCat.image ? (
                                <div className="relative w-full aspect-[3/2] rounded-xl overflow-hidden bg-muted">
                                  <img src={editCat.image} alt="" className="w-full h-full object-cover" />
                                  <div className="absolute inset-0 flex items-end justify-between gap-2 p-2">
                                    <button
                                      onClick={() => catImgRef.current?.click()}
                                      className="flex-1 py-1.5 rounded-lg bg-black/60 text-white text-[11px] font-medium flex items-center justify-center gap-1 hover:bg-black/80 transition-colors"
                                    >
                                      <Upload className="w-3 h-3" />
                                      تغيير الصورة
                                    </button>
                                    <button
                                      onClick={() => setEditCat(ec => ec ? { ...ec, image: null } : ec)}
                                      className="px-3 py-1.5 rounded-lg bg-red-500/80 text-white text-[11px] font-medium hover:bg-red-600 transition-colors"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  onClick={() => catImgRef.current?.click()}
                                  className="w-full aspect-[3/2] rounded-xl border-2 border-dashed border-border hover:border-secondary/60 transition-colors flex flex-col items-center justify-center gap-1.5 bg-muted/30"
                                  data-testid={`btn-upload-cat-img-${c.id}`}
                                >
                                  <ImageIcon className="w-6 h-6 text-foreground/25" />
                                  <span className="text-xs text-foreground/40">انقري لرفع صورة الغلاف</span>
                                </button>
                              )}
                            </div>
                            <input
                              value={editCat.name}
                              onChange={e => setEditCat(ec => ec ? { ...ec, name: e.target.value } : ec)}
                              className="w-full border border-border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 bg-card"
                              data-testid={`input-edit-cat-name-${c.id}`}
                            />
                            <input
                              value={editCat.nameEn}
                              onChange={e => setEditCat(ec => ec ? { ...ec, nameEn: e.target.value } : ec)}
                              placeholder="الاسم بالإنجليزية"
                              dir="ltr"
                              className="w-full border border-border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 bg-card"
                              data-testid={`input-edit-cat-name-en-${c.id}`}
                            />
                            <input
                              value={editCat.nameHe}
                              onChange={e => setEditCat(ec => ec ? { ...ec, nameHe: e.target.value } : ec)}
                              placeholder="השם בעברית"
                              className="w-full border border-border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 bg-card"
                              data-testid={`input-edit-cat-name-he-${c.id}`}
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={saveCategory}
                                disabled={!editCat.name.trim() || updateCatMutation.isPending}
                                className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-40"
                                data-testid={`btn-save-cat-${c.id}`}
                              >
                                {updateCatMutation.isPending ? "جاري الحفظ..." : "حفظ"}
                              </button>
                              <button
                                onClick={() => { setEditCat(null); setCatError(""); }}
                                className="flex-1 py-2 rounded-xl border border-border text-xs font-semibold text-foreground/60"
                              >
                                إلغاء
                              </button>
                            </div>
                            <p className="text-[10px] text-foreground/40">تغيير الاسم سيحدّث كل المنتجات المرتبطة بهذا القسم تلقائياً</p>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {/* Reorder arrows */}
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <button
                                onClick={() => moveCategory(c.id, "up")}
                                disabled={(cats ?? []).findIndex(x => x.id === c.id) === 0 || updateCatMutation.isPending}
                                className="p-0.5 rounded text-foreground/30 hover:text-primary disabled:opacity-20 transition-colors"
                                title="تحريك لأعلى"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => moveCategory(c.id, "down")}
                                disabled={(cats ?? []).findIndex(x => x.id === c.id) === (cats ?? []).length - 1 || updateCatMutation.isPending}
                                className="p-0.5 rounded text-foreground/30 hover:text-primary disabled:opacity-20 transition-colors"
                                title="تحريك لأسفل"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </div>
                            {/* Thumbnail preview */}
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted shrink-0 border border-border/40">
                              {c.image
                                ? <img src={c.image} alt="" className="w-full h-full object-cover" />
                                : <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-5 h-5 text-foreground/20" /></div>
                              }
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate">{c.name}</p>
                              {c.nameEn && <p className="text-[11px] text-foreground/40" dir="ltr">{c.nameEn}</p>}
                            </div>
                            <button
                              onClick={() => { setCatError(""); setEditCat({ id: c.id, name: c.name, nameEn: c.nameEn ?? "", nameHe: c.nameHe ?? "", image: c.image ?? null }); }}
                              className="p-2 rounded-lg text-foreground/40 hover:text-primary hover:bg-primary/5 transition-colors"
                              data-testid={`btn-edit-cat-${c.id}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteCategory(c.id)}
                              disabled={deleteCatMutation.isPending}
                              className="p-2 rounded-lg text-foreground/40 hover:text-red-500 hover:bg-red-500/5 transition-colors disabled:opacity-40"
                              data-testid={`btn-delete-cat-${c.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    {(cats ?? []).length === 0 && (
                      <p className="px-4 py-6 text-center text-sm text-foreground/40">لا توجد أقسام بعد</p>
                    )}
                  </div>
                  <p className="text-[10px] text-foreground/40 text-center">لا يمكن حذف قسم يحتوي على منتجات — انقلي المنتجات لقسم آخر أولاً</p>
                </div>
              )}
            </div>

            {/* Save button (add or edit view) */}
            {section === "products" && (view === "add" || view === "edit") && (
              <div className="px-5 py-5 border-t border-border/30 shrink-0">
                {saveError && (
                  <p className="text-center text-sm text-red-500 mb-2">{saveError}</p>
                )}
                <button
                  onClick={view === "edit" ? handleEdit : handleSave}
                  disabled={!canSave || createMutation.isPending || updateMutation.isPending}
                  className={`w-full py-4 rounded-2xl font-bold text-base transition-all flex items-center justify-center gap-2 ${
                    saved
                      ? "bg-green-500/15 text-green-600"
                      : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
                  }`}
                  data-testid="btn-save-product"
                >
                  {saved ? "✓ تم الحفظ" : (createMutation.isPending || updateMutation.isPending) ? "جاري الحفظ..." : view === "edit" ? (
                    <><Pencil className="w-4 h-4" />حفظ التعديلات</>
                  ) : (
                    <><Plus className="w-4 h-4" />حفظ المنتج</>
                  )}
                </button>
                <p className="text-center text-xs text-foreground/30 mt-2">الحقول المطلوبة: الاسم + السعر + صورة واحدة على الأقل + مقاس واحد على الأقل</p>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
