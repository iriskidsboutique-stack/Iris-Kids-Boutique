import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { X, Plus, Trash2, Upload, Lock, Package, LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAdminLogin,
  useListProducts,
  useCreateProduct,
  useDeleteProduct,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { CATEGORIES, BABY_SIZES } from "./types";

const TOKEN_KEY = "iris_admin_token";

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
  imageDataUrl: string;
};

const emptyForm: FormState = {
  name: "", category: CATEGORIES[0], price: "",
  description: "", sizes: [], tag: "", imageDataUrl: "",
};

export default function AdminPanel({ onClose }: Props) {
  const [authed, setAuthed]     = useState(false);
  const [pw, setPw]             = useState("");
  const [pwError, setPwError]   = useState(false);
  const [view, setView]         = useState<"list" | "add">("list");
  const [form, setForm]         = useState<FormState>(emptyForm);
  const [saved, setSaved]       = useState(false);
  const [saveError, setSaveError] = useState("");
  const fileRef                 = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const { data: products } = useListProducts();
  const loginMutation  = useAdminLogin();
  const createMutation = useCreateProduct();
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

  const toggleSize = (s: string) =>
    setForm(f => ({
      ...f,
      sizes: f.sizes.includes(s) ? f.sizes.filter(x => x !== s) : [...f.sizes, s],
    }));

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setForm(f => ({ ...f, imageDataUrl: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.price || !form.imageDataUrl || createMutation.isPending) return;
    setSaveError("");
    createMutation.mutate(
      {
        data: {
          name: form.name.trim(),
          category: form.category,
          price: Number(form.price),
          tag: form.tag.trim() || null,
          description: form.description.trim() || null,
          sizes: form.sizes.length ? form.sizes : BABY_SIZES,
          imageDataUrl: form.imageDataUrl,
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
                      <div key={prod.id} className="flex items-center gap-3 px-4 py-3 border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted shrink-0">
                          <img src={prod.imageDataUrl} alt={prod.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-serif text-sm font-semibold text-primary truncate">{prod.name}</p>
                          <p className="text-xs text-foreground/40 font-sans">{prod.category} • ₪{prod.price}</p>
                          {prod.description && (
                            <p className="text-xs text-foreground/35 mt-0.5 truncate">{prod.description}</p>
                          )}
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
                    ))
                  )}
                </div>
              )}

              {/* ADD FORM */}
              {view === "add" && (
                <div className="px-5 py-5 space-y-4">
                  {/* Image upload */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">صورة المنتج *</label>
                    <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} className="hidden" data-testid="input-image" />
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-border hover:border-secondary/60 transition-colors flex flex-col items-center justify-center gap-2 bg-muted/30 overflow-hidden"
                      data-testid="btn-upload-image"
                    >
                      {form.imageDataUrl ? (
                        <img src={form.imageDataUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-foreground/25" />
                          <span className="text-sm text-foreground/40">اضغط لرفع صورة</span>
                        </>
                      )}
                    </button>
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

                  {/* Sizes */}
                  <div>
                    <label className="block text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-widest">
                      المقاسات المتاحة
                      <span className="normal-case text-foreground/30 mr-1">(إذا تركت فارغاً ستظهر جميع المقاسات)</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {BABY_SIZES.map(s => (
                        <button
                          key={s} type="button"
                          onClick={() => toggleSize(s)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                            form.sizes.includes(s)
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-card text-foreground/60 border-border/60 hover:border-primary/40"
                          }`}
                          data-testid={`toggle-size-${s}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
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
                  disabled={!form.name.trim() || !form.price || !form.imageDataUrl || createMutation.isPending}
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
                <p className="text-center text-xs text-foreground/30 mt-2">الحقول المطلوبة: الاسم + السعر + الصورة</p>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
