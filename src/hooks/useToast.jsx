import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const TOAST_DURATION_MS = 3400;
const EASE = [0.22, 1, 0.36, 1];

const TOAST_META = {
  success: {
    label: "Berhasil",
    icon: CheckCircle2,
    accent: "#34d399",
    iconWrap: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
    glow: "rgba(52, 211, 153, 0.18)",
  },
  error: {
    label: "Gagal",
    icon: AlertCircle,
    accent: "#f87171",
    iconWrap: "border-red-400/30 bg-red-400/15 text-red-300",
    glow: "rgba(248, 113, 113, 0.18)",
  },
  info: {
    label: "Info",
    icon: Info,
    accent: "#B19EEF",
    iconWrap: "border-[#B19EEF]/35 bg-[#B19EEF]/15 text-[#B19EEF]",
    glow: "rgba(177, 158, 239, 0.2)",
  },
};

const Toast = ({ id, message, isVisible, onClose, type = "success" }) => {
  const reduce = useReducedMotion();
  const meta = TOAST_META[type] || TOAST_META.info;
  const Icon = meta.icon;

  useEffect(() => {
    if (!isVisible) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isVisible, id, onClose]);

  return (
    <div className="pointer-events-none fixed bottom-5 right-4 z-[70] flex justify-end sm:bottom-6 sm:right-6">
      <AnimatePresence mode="wait">
        {isVisible && (
          <motion.div
            key={id || message}
            role="status"
            aria-live="polite"
            initial={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.97 }
            }
            transition={{ duration: 0.24, ease: EASE }}
            className="pointer-events-auto relative w-full min-w-[280px] max-w-[400px] overflow-hidden rounded-2xl border border-white/12 bg-[#121217]/95 px-4 py-3.5 text-[#fafafa] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.92)] backdrop-blur-xl font-jakarta"
          >
            {/* Top accent shimmer line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${meta.accent} 50%, transparent 100%)`,
              }}
            />

            {/* Subtle corner ambient glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-6 -top-6 h-24 w-24 rounded-full blur-xl"
              style={{
                background: `radial-gradient(circle, ${meta.glow} 0%, transparent 70%)`,
              }}
            />

            <div className="relative z-10 flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.iconWrap}`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <p
                  className="font-mono text-[10px] uppercase tracking-[0.16em]"
                  style={{ color: meta.accent }}
                >
                  {meta.label}
                </p>
                <p className="mt-0.5 text-sm font-medium leading-snug text-[#fafafa]">
                  {message}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup notifikasi"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-neutral-400 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>

            {/* Auto-dismiss progress bar */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{
                duration: TOAST_DURATION_MS / 1000,
                ease: "linear",
              }}
              style={{
                transformOrigin: "left",
                backgroundColor: meta.accent,
              }}
              className="absolute inset-x-0 bottom-0 h-[2px] opacity-70"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const useToast = () => {
  const [toast, setToast] = useState({
    id: 0,
    isVisible: false,
    message: "",
    type: "success",
  });

  const showToast = useCallback((message, type = "success") => {
    setToast({
      id: Date.now() + Math.random(),
      isVisible: true,
      message,
      type,
    });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  }, []);

  const ToastComponent = useCallback(
    () => (
      <Toast
        id={toast.id}
        message={toast.message}
        isVisible={toast.isVisible}
        onClose={hideToast}
        type={toast.type}
      />
    ),
    [toast.id, toast.message, toast.isVisible, toast.type, hideToast],
  );

  return {
    toast,
    showToast,
    hideToast,
    ToastComponent,
  };
};

export default useToast;
