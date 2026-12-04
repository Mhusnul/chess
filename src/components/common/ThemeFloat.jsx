import { Moon, Sun } from "lucide-react";

export function ThemeFloat({ theme = "dark", onToggle }) {
  const isLight = theme === "light";

  return (
    <button
      type="button"
      data-theme-toggle=""
      onClick={onToggle}
      aria-pressed={isLight}
      aria-label={isLight ? "Aktifkan tema gelap" : "Aktifkan tema cerah"}
      title="Ganti tema cerah / gelap"
      className={`fixed bottom-6 right-6 z-40 group flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-3 backdrop-blur-xl transition-all duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B19EEF] focus-visible:ring-offset-2 font-jakarta ${
        isLight
          ? "border-[#12101c]/15 bg-white/90 text-[#12101c] shadow-[0_8px_30px_rgba(18,16,28,0.14)] hover:bg-white hover:border-[#12101c]/30 focus-visible:ring-offset-[#f7f6fb]"
          : "border-white/15 bg-[#0b0716]/90 text-white shadow-[0_8px_30px_rgba(0,0,0,0.65)] hover:border-white/35 hover:bg-[#130d24] focus-visible:ring-offset-[#0a0a0a]"
      }`}
    >
      <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
            isLight ? "bg-amber-400" : "bg-[#B19EEF]"
          }`}
        />
        <span
          className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
            isLight ? "bg-amber-500" : "bg-[#B19EEF]"
          }`}
        />
      </span>

      <span className="relative flex h-[18px] w-[18px] items-center justify-center" aria-hidden="true">
        {isLight ? (
          <Moon
            size={18}
            className="text-[#12101c] transition-transform duration-300 group-hover:-rotate-12"
          />
        ) : (
          <Sun
            size={18}
            className="text-white transition-transform duration-300 group-hover:rotate-45"
          />
        )}
      </span>

      <span className="hidden sm:inline text-xs font-semibold tracking-wide">
        {isLight ? "Mode Gelap" : "Mode Cerah"}
      </span>
    </button>
  );
}

export default ThemeFloat;
