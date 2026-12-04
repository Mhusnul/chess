import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Loader2, Trash2 } from "lucide-react";
import BlurText from "../reactbits/BlurText";
import ShinyText from "../reactbits/ShinyText";

/* ============================================================================
 * React Bits Pro Dark Primitives (CMS Modules)
 * ========================================================================== */

export const RB_PANEL =
  "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111116] text-[#fafafa]";
export const RB_PANEL_HEAD =
  "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5";
export const RB_PANEL_BODY =
  "mx-1.5 mb-1.5 flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#0a0a0e]";
export const RB_PANEL_FOOT =
  "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5";

export const RB_PRIMARY_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-3.5 text-xs font-semibold text-[#0a0a0a] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.45)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";
export const RB_SECONDARY_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#16161d] px-3 text-xs font-medium text-[#fafafa] shadow-[0_1px_2px_rgba(0,0,0,0.35)] transition hover:border-white/25 hover:bg-[#1e1e28] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";
export const RB_ACCENT_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-3 text-xs font-medium text-[#fafafa] transition hover:border-[#B19EEF]/65 hover:bg-[#B19EEF]/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";
export const RB_DANGER_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/15 px-3 text-xs font-medium text-red-200 transition hover:bg-red-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";

export const RB_INPUT =
  "w-full rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-3 py-2 text-sm text-[#fafafa] placeholder:text-neutral-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] transition hover:border-white/25 focus:border-[#B19EEF] focus:outline-none focus:ring-2 focus:ring-[#B19EEF]/20 disabled:cursor-not-allowed disabled:opacity-50 [color-scheme:dark]";
export const RB_SEARCH_INPUT =
  "h-9 w-full rounded-lg border border-white/[0.1] bg-[#0a0a0e] pl-8 pr-3 text-xs text-[#fafafa] placeholder:text-neutral-500 transition hover:border-white/20 focus:border-[#B19EEF] focus:outline-none";

export const RB_SEG_TRACK =
  "inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] p-0.5";
export const RB_SEG_ITEM = (active) =>
  `inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
    active
      ? "bg-[#1f1d2d] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
      : "text-neutral-400 hover:text-neutral-200"
  }`;

export const AdminPageHeader = ({
  eyebrow,
  icon: Icon,
  title,
  subtitle,
  actions,
}) => (
  <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div>
      {eyebrow && (
        <div className="inline-flex items-center gap-2 rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/10 px-3 py-1">
          {Icon ? (
            <Icon className="h-3.5 w-3.5 text-[#B19EEF]" />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]" />
          )}
          <ShinyText
            text={eyebrow}
            speed={4}
            className="text-[11px] font-medium text-[#d8ccff]"
          />
        </div>
      )}
      <BlurText
        as="h1"
        text={title}
        delay={45}
        className="mt-2.5 font-instrument-serif text-3xl text-[#fafafa] sm:text-4xl"
      />
      {subtitle && (
        <p className="mt-1 text-sm text-neutral-400">{subtitle}</p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    )}
  </div>
);

export const RbTableSkeleton = ({ cols = 6, rows = 5 }) => (
  <>
    {Array.from({ length: rows }).map((_, r) => (
      <tr key={r} className="border-b border-white/[0.06] last:border-0">
        {Array.from({ length: cols }).map((__, c) => (
          <td key={c} className="px-4 py-3.5">
            {c === cols - 1 ? (
              <div className="flex justify-end gap-1.5">
                <div className="h-7 w-7 animate-pulse rounded-md bg-white/[0.05]" />
                <div className="h-7 w-7 animate-pulse rounded-md bg-white/[0.05]" />
              </div>
            ) : (
              <div
                className={`h-4 animate-pulse rounded bg-white/[0.05] ${
                  c === 0
                    ? "w-24"
                    : c === 1
                      ? "w-40"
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

export const RbConfirmModal = ({
  open,
  title = "Hapus Data?",
  message,
  confirmLabel = "Ya, Hapus",
  loading = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && !loading && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !loading && onCancel()}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#111116] p-6 text-center text-[#fafafa] shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-red-400/30 bg-red-500/15 text-red-300">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
              {title}
            </h3>
            {message && (
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                {message}
              </p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className={`${RB_SECONDARY_BTN} h-9 w-full`}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className={`${RB_DANGER_BTN} h-9 w-full border-red-500/40 bg-red-600/80 text-white hover:bg-red-600`}
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{confirmLabel}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const RbField = ({ label, hint, required, children }) => (
  <label className="block">
    <span className="mb-1.5 flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-neutral-300">
        {label}
        {required && <span className="text-[#B19EEF]"> *</span>}
      </span>
      {hint && <span className="font-mono text-[11px] text-neutral-500">{hint}</span>}
    </span>
    {children}
  </label>
);

export const RbSection = ({ title, children }) => (
  <section className="space-y-3.5">
    <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-neutral-400">
      {title}
    </h3>
    {children}
  </section>
);

export const RbToggle = ({ checked, onChange, label, description }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#0a0a0e] px-4 py-3 text-left transition hover:border-white/20"
  >
    <span>
      <span className="block text-sm font-medium text-[#fafafa]">{label}</span>
      {description && (
        <span className="mt-0.5 block text-xs text-neutral-400">
          {description}
        </span>
      )}
    </span>
    <span
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? "bg-[#B19EEF]" : "bg-neutral-700"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </span>
  </button>
);

export const RbDrawer = ({
  title,
  subtitle,
  onClose,
  onSubmit,
  saving,
  disabled,
  wide = false,
  submitLabel = "Simpan",
  children,
}) => {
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
        className="absolute inset-0 bg-black/75 backdrop-blur-sm animate-[fadeIn_.18s_ease-out]"
        onClick={onClose}
      />
      <form
        onSubmit={onSubmit}
        className={`relative flex h-full w-full ${
          wide ? "max-w-3xl" : "max-w-xl"
        } flex-col border-l border-white/[0.1] bg-[#111116] text-[#fafafa] shadow-2xl animate-[slideIn_.22s_ease-out]`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, #B19EEF 50%, transparent 100%)",
          }}
        />
        <header className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#111116] px-5 pt-5 pb-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate font-instrument-serif text-2xl text-[#fafafa]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate font-mono text-xs text-neutral-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-white/[0.08] bg-[#111116] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className={`${RB_SECONDARY_BTN} h-9 px-4`}
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || disabled}
            className={`${RB_PRIMARY_BTN} h-9 px-5`}
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{submitLabel}</span>
          </button>
        </footer>
      </form>
    </div>
  );
};

/* ============================================================================
 * Legacy Light Primitives (preserved for CMS sub-pages pending Tahap 2/3)
 * ========================================================================== */

export const inputCls =
  "w-full bg-white border border-neutral-200 rounded-xl px-3.5 py-2.5 text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#F4622A] focus:ring-4 focus:ring-[#F4622A]/10 transition";

export const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse bg-neutral-200/80 rounded-xl ${className}`} />
);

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
