import { useEffect } from "react";
import { X, Loader2, Trash2 } from "lucide-react";

export const inputCls =
  "w-full bg-white border border-neutral-200 rounded-xl px-3.5 py-2.5 text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#F4622A] focus:ring-4 focus:ring-[#F4622A]/10 transition";

export const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse bg-neutral-200/80 rounded-xl ${className}`} />
);

// Skeleton baris tabel agar struktur tabel tetap tampil saat memuat data
export const TableSkeleton = ({ cols = 6, rows = 6 }) => (
  <>
    {Array.from({ length: rows }).map((_, r) => (
      <tr key={r} className="border-b border-neutral-100 last:border-0">
        {Array.from({ length: cols }).map((__, c) => (
          <td key={c} className="p-3.5">
            {c === cols - 1 ? (
              <div className="flex justify-end gap-1.5">
                <Skeleton className="w-8 h-8 rounded-lg" />
                <Skeleton className="w-8 h-8 rounded-lg" />
              </div>
            ) : (
              <Skeleton
                className={`h-4 rounded-lg ${
                  c === 0
                    ? "w-10"
                    : c === 1
                    ? "w-44"
                    : c === 2
                    ? "w-28"
                    : "w-20"
                }`}
              />
            )}
          </td>
        ))}
      </tr>
    ))}
  </>
);

// Modal konfirmasi hapus (menggantikan window.confirm bawaan browser)
export const ConfirmModal = ({
  open,
  title = "Hapus Data?",
  message,
  confirmLabel = "Ya, Hapus",
  loading = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && !loading && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-neutral-900/45 backdrop-blur-[2px] animate-[fadeIn_.18s_ease-out]"
        onClick={() => !loading && onCancel()}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl text-center animate-[scaleIn_.2s_ease-out]"
      >
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
          <Trash2 className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-neutral-900">{title}</h3>
        {message && (
          <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">
            {message}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2.5 mt-6">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="py-2.5 px-4 rounded-full bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-neutral-700 font-medium text-sm transition"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white font-semibold text-sm transition"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Field = ({ label, hint, required, children }) => (
  <label className="block">
    <span className="flex items-center justify-between mb-1.5">
      <span className="text-sm font-medium text-neutral-800">
        {label}
        {required && <span className="text-[#F4622A]"> *</span>}
      </span>
      {hint && <span className="text-xs text-neutral-400">{hint}</span>}
    </span>
    {children}
  </label>
);

export const Section = ({ title, children }) => (
  <section className="space-y-4">
    <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">{title}</h3>
    {children}
  </section>
);

export const Toggle = ({ checked, onChange, label, description }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-4 text-left bg-neutral-50 rounded-2xl px-4 py-3"
  >
    <span>
      <span className="block text-sm font-medium text-neutral-800">{label}</span>
      {description && <span className="block text-xs text-neutral-500">{description}</span>}
    </span>
    <span
      className={`relative shrink-0 w-11 h-6 rounded-full transition ${
        checked ? "bg-[#F4622A]" : "bg-neutral-300"
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </span>
  </button>
);

// Panel geser dari kanan: header & footer tetap, isi bisa di-scroll
export const Drawer = ({ title, subtitle, onClose, onSubmit, saving, disabled, wide = false, submitLabel = "Simpan", children }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-neutral-900/40 backdrop-blur-[2px] animate-[fadeIn_.2s_ease-out]"
        onClick={onClose}
      />
      <form
        onSubmit={onSubmit}
        className={`relative w-full ${wide ? "max-w-3xl" : "max-w-xl"} h-full bg-neutral-50 sm:rounded-l-[2rem] shadow-2xl flex flex-col animate-[slideIn_.25s_ease-out]`}
      >
        <header className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 bg-white sm:rounded-tl-[2rem] border-b border-neutral-100">
          <div>
            <h2 className="text-xl font-bold text-neutral-900">{title}</h2>
            {subtitle && <p className="text-sm text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 shrink-0 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-8">{children}</div>

        <footer className="flex items-center justify-end gap-2 px-6 sm:px-8 py-4 bg-white border-t border-neutral-100">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full text-sm font-medium text-neutral-600 hover:bg-neutral-100"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || disabled}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-neutral-900 hover:bg-neutral-700 disabled:opacity-60 text-white font-semibold text-sm"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitLabel}
          </button>
        </footer>
      </form>
    </div>
  );
};
