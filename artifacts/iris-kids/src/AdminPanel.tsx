import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { X, Plus, Trash2, Upload, Lock, Package, LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAdminLogin,
  useListProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { CATEGORIES } from "./types";

const TOKEN_KEY = "iris_admin_token";
const MAX_IMAGES = 6;

interface Props {
  onClose: () => void;
}

type FormState = {
  name: string;
  category: string;
  price: string;
  description: string;
  sizes: string[];
  tag: string;
  images: string[];
};

const emptyForm: FormState = {
  name: "", category: CATEGORIES[0], price: "",
  description: "", sizes: [], tag: "", images: [],
};

export default function AdminPanel({ onClose }: Props) {
  const [authed, setAuthed]     = useState(false);
  const [pw, setPw]             = useState("");
  const [pwError, setPwError]   = useState(false);
  const [view, setView]         = useState<"list" | "add">("list");
  const [form, setForm]         = useState<FormState>(emptyForm);
  const [sizeInput, setSizeInput] = useState("");
  const [saved, setSaved]       = useState(false);
  const [saveError, setSaveError] = useState("");
  const fileRef                 = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const { data: products } = useListProducts();
  const loginMutation  = useAdminLogin();
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  useEffect(() => {
    if (sessionStorage.getItem(TOKEN_KEY)) setAuthed(true);
  }, []);

  const invalidateProducts = () =>
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });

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

  const handleImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    files.slice(0, MAX_IMAGES).forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        const url = ev.target?.result as string;
        setForm(f => f.images.length >= MAX_IMAGES ? f : { ...f, images: [...f.images, url] });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const removeImage = (idx: number) =>
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));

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

  const canSave = form.name.trim() && form.price && form.images.length > 0 && form.sizes.length > 0;

  const handleSave = () => {
    if (!canSave || createMutation.isPending) return;
    setSaveError("");
    createMutation.mutate(
      {
        data: {
          name: form.name.trim(),
          category: form.category,
          price: Number(form.price),
          tag: form.tag.trim() || null,
          description: form.description.trim() || null,
          sizes: form.sizes,
          soldOutSizes: [],
          images: form.images,
        },
      },
      {
        onSuccess: () => {
          invalidateProducts();
          setSaved(true);
          setTimeout(() => { setSaved(false); setForm(emptyForm); setView("list"); }, 900);
        },
        onError: (err) => {
          handleAuthError(err.status);
          setSaveError(err.status === 401 ? "انتهت الجلسة — سجّلي الدخول مجدداً" : "حدث خطأ أثناء الحفظ — حاولي مرة أخرى");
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
    <div className="fixed inset-0 z-[400] flex items-end md:items-center justify-center" dir="rtl">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="relative w-full md:max-w-xl bg-background rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden"
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 260 }}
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
            {/* Sub-nav */}
            <div className="flex border-b border-border/40 shrink-0">
              <button
                onClick={() => setView("list")}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${view === "list" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
              >
                المنتجات ({products?.length ?? 0})
              </button>
              <button
                onClick={() => setView("add")}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${view === "add" ? "text-primary border-b-2 border-primary" : "text-foreground/40 hover:text-foreground/70"}`}
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة منتج
              </button>
            </div>

            <div className="overflow-y-auto flex-1">

              {/* LIST VIEW */}
              {view === "list" && (
                <div className="py-3">
                  {!products || products.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-14 text-foreground/30">
                      <Package className="w-12 h-12" strokeWidth={1} />
                      <p className="text-sm">لا توجد منتجات مضافة بعد</p>
                      <button onClick={() => setView("add")} className="text-xs text-secondary underline underline-offset-2 font-medium">
                        أضف أول منتج
                      </button>
                    </div>
                  ) : (
                    products.map(prod => (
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
                          </div>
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
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ADD FORM */}
              {view === "add" && (
                <div className="px-5 py-5 space-y-4">
                  {/* Images upload */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">
                      صور المنتج * <span className="normal-case text-foreground/30">(حتى {MAX_IMAGES} صور)</span>
                    </label>
                    <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleImages} className="hidden" data-testid="input-image" />
                    <div className="grid grid-cols-3 gap-2">
                      {form.images.map((img, i) => (
                        <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-muted group">
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          {i === 0 && (
                            <span className="absolute bottom-1 right-1 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                              رئيسية
                            </span>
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

                  {/* Category */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">القسم</label>
                    <select
                      value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card"
                      data-testid="select-category"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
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

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-1.5 uppercase tracking-widest">وصف المنتج</label>
                    <textarea
                      placeholder="مثال: طقم مولود من قطن 100% ناعم — يشمل بودي وسروال وقبعة مع تفاصيل دانتيل أنيقة"
                      value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      rows={3}
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-card resize-none leading-relaxed"
                      data-testid="input-description"
                    />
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
                </div>
              )}
            </div>

            {/* Save button (only in add view) */}
            {view === "add" && (
              <div className="px-5 py-5 border-t border-border/30 shrink-0">
                {saveError && (
                  <p className="text-center text-sm text-red-500 mb-2">{saveError}</p>
                )}
                <button
                  onClick={handleSave}
                  disabled={!canSave || createMutation.isPending}
                  className={`w-full py-4 rounded-2xl font-bold text-base transition-all flex items-center justify-center gap-2 ${
                    saved
                      ? "bg-green-500/15 text-green-600"
                      : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
                  }`}
                  data-testid="btn-save-product"
                >
                  {saved ? "✓ تم الحفظ" : createMutation.isPending ? "جاري الحفظ..." : (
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
