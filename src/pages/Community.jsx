import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Crown,
  Globe,
  MessageCircle,
  Newspaper,
  Users,
  Zap,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import GsapSmoothWrapper from "../components/common/GsapSmoothWrapper";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import CommunityChessArena3D from "../components/reactbits/CommunityChessArena3D";
import ChessPieceMiniIcon from "../components/reactbits/ChessPieceMiniIcon";
import { supabase } from "../utils/supabase";
import { useSiteSettings } from "../hooks/useSiteSettings";
import useToast from "../hooks/useToast.jsx";

export const COMMUNITY_ICONS = {
  crown: Crown,
  message: MessageCircle,
  newspaper: Newspaper,
  users: Users,
  globe: Globe,
};

const EASE = [0.22, 1, 0.36, 1];

const RIBBON_TEXT =
  "SPARRING KOMUNITAS  ·  ♕ DISKUSI POSISI  ·  TURNAMEN ONLINE  ·  ♔ @dzithschess  ·  PUZZLE HARIAN  ·  ♖ GABUNG SEKARANG";

const PIECE_BY_ICON = {
  crown: "king",
  message: "queen",
  newspaper: "bishop",
  users: "pawn",
  globe: "rook",
};

const CARD_SQUARES = ["e4", "d5", "g1", "c4", "f3", "b6"];

function resolveCardTheme(item, index) {
  const haystack = `${item?.title || ""} ${item?.icon || ""}`.toLowerCase();
  const num = String(index + 1).padStart(2, "0");
  const square = CARD_SQUARES[index % CARD_SQUARES.length];

  if (haystack.includes("discord")) {
    return {
      num,
      square,
      accent: "#7c6eff",
      glow: "rgba(124, 110, 255, 0.18)",
      dot: "bg-[#7c6eff]",
      piece: PIECE_BY_ICON[item?.icon] || "rook",
    };
  }
  if (haystack.includes("whatsapp") || haystack.includes("brosur")) {
    return {
      num,
      square,
      accent: "#34d399",
      glow: "rgba(52, 211, 153, 0.16)",
      dot: "bg-emerald-400",
      piece: PIECE_BY_ICON[item?.icon] || "queen",
    };
  }
  if (haystack.includes("chess.com") || haystack.includes("club")) {
    return {
      num,
      square,
      accent: "#a3e635",
      glow: "rgba(163, 230, 53, 0.15)",
      dot: "bg-lime-400",
      piece: PIECE_BY_ICON[item?.icon] || "king",
    };
  }
  return {
    num,
    square,
    accent: "#B19EEF",
    glow: "rgba(177, 158, 239, 0.16)",
    dot: "bg-[#B19EEF]",
    piece: PIECE_BY_ICON[item?.icon] || "bishop",
  };
}

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

function CommunityPlatformCard({
  item,
  index,
  yParallax,
  reduceMotion,
  onJoin,
}) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);
  const Icon = COMMUNITY_ICONS[item.icon] || Crown;
  const theme = resolveCardTheme(item, index);
  const features = Array.isArray(item.features) ? item.features : [];
  const isActive = item.status === "Active";

  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 220, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawRy, { stiffness: 220, damping: 24, mass: 0.5 });

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    el.style.setProperty("--mx", `${px}px`);
    el.style.setProperty("--my", `${py}px`);

    if (!reduceMotion && rect.width > 0 && rect.height > 0) {
      const nx = (px / rect.width - 0.5) * 2;
      const ny = (py / rect.height - 0.5) * 2;
      rawRy.set(nx * 4.5);
      rawRx.set(-ny * 4.5);
    }
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawRx.set(0);
    rawRy.set(0);
  };

  return (
    <motion.div
      style={
        reduceMotion
          ? undefined
          : { y: yParallax, perspective: 900 }
      }
      className="h-full will-change-transform"
    >
      <motion.article
        ref={cardRef}
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{
          duration: 0.6,
          ease: EASE,
          delay: Math.min((index % 2) * 0.08, 0.2),
        }}
        style={
          reduceMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141414]/90 p-6 sm:p-7 transition-colors duration-300 hover:border-white/20"
      >
        {/* Top neon accent shimmer line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] opacity-40 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${theme.accent} 50%, transparent 100%)`,
          }}
        />

        {/* Subtle checkered chessboard corner texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-44 w-44 opacity-[0.045] transition-opacity duration-300 group-hover:opacity-[0.08] [mask-image:radial-gradient(circle_at_top_right,black_10%,transparent_72%)]"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #fff 25%, transparent 25%), linear-gradient(-45deg, #fff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #fff 75%), linear-gradient(-45deg, transparent 75%, #fff 75%)",
            backgroundSize: "24px 24px",
            backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
          }}
        />

        {/* Corner ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full opacity-60 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
          style={{ backgroundColor: theme.glow }}
        />

        {/* Cursor spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(320px circle at var(--mx, 50%) var(--my, 35%), ${theme.glow}, transparent 70%)`,
          }}
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between">
          <div>
            {/* 2-Side Card Header: Editorial Info left + Floating 3D Piece Stage right */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-400">
                    {theme.num} &middot; {theme.square}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isActive
                        ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                        : "border-white/15 bg-white/[0.05] text-neutral-400"
                    }`}
                  >
                    {isActive && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      </span>
                    )}
                    <span>{item.status}</span>
                  </span>
                </div>

                <h3 className="mt-3 font-instrument-serif text-[2rem] leading-[1.04] tracking-[-0.02em] text-[#fafafa] sm:text-[2.3rem]">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[#a3a3a3]">
                  {item.description}
                </p>
              </div>

              {/* Right 3D Floating Piece Stage */}
              <div
                aria-hidden="true"
                className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28"
              >
                <div
                  className="pointer-events-none absolute inset-2 rounded-full opacity-40 blur-xl transition-opacity duration-300 group-hover:opacity-80"
                  style={{ backgroundColor: theme.glow }}
                />
                <div
                  className={`relative h-full w-full transition-transform duration-300 ${
                    hovered
                      ? "scale-110 drop-shadow-[0_0_18px_rgba(177,158,239,0.5)]"
                      : "drop-shadow-[0_0_10px_rgba(177,158,239,0.22)]"
                  }`}
                >
                  <ChessPieceMiniIcon piece={theme.piece} hovered={hovered} />
                </div>
              </div>
            </div>

            {/* Features as Glass Chips */}
            {features.length > 0 && (
              <div className="mt-6">
                <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                  <Zap
                    className="h-3 w-3"
                    style={{ color: theme.accent }}
                    aria-hidden
                  />
                  <span>Fitur Utama</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {features.map((feature, fIdx) => (
                    <span
                      key={fIdx}
                      className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-neutral-300 transition-colors duration-200 group-hover:border-white/[0.14] group-hover:text-white"
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${theme.dot}`}
                      />
                      <span>{feature}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Balanced Footer: Member stats + CTA Pill */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-neutral-400">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                <Icon
                  className="h-3.5 w-3.5"
                  style={{ color: theme.accent }}
                  aria-hidden
                />
              </span>
              <span>{item.members}</span>
            </div>

            {isActive ? (
              <button
                type="button"
                onClick={() => onJoin(item.link)}
                className="group/btn relative inline-flex h-10 cursor-pointer items-center gap-2 overflow-hidden rounded-full bg-[#fafafa] pr-4 pl-5 text-xs font-semibold text-[#0a0a0a] transition-all hover:bg-neutral-200 active:scale-[0.98]"
              >
                <span>Bergabung Sekarang</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                  aria-hidden
                />
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex h-10 cursor-not-allowed items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-neutral-500"
              >
                <Users className="h-3.5 w-3.5" aria-hidden />
                <span>Coming Soon</span>
              </button>
            )}
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}

function Community() {
  const [communityItems, setCommunityItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { whatsapp_number: whatsappNumber } = useSiteSettings();
  const { showToast, ToastComponent } = useToast();
  const reduceMotion = useReducedMotion();

  const heroRef = useRef(null);
  const platformsRef = useRef(null);
  const ctaRef = useRef(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const ribbonX = useTransform(heroScroll, [0, 1], ["-6%", "5%"]);

  const { scrollYProgress: platScroll } = useScroll({
    target: platformsRef,
    offset: ["start end", "end start"],
  });
  const smoothPlat = useSpring(platScroll, {
    stiffness: 90,
    damping: 26,
    mass: 0.4,
  });
  const platOddY = useTransform(smoothPlat, [0, 0.5, 1], [18, 0, -10]);
  const platEvenY = useTransform(smoothPlat, [0, 0.5, 1], [36, 0, -20]);

  const { scrollYProgress: ctaScroll } = useScroll({
    target: ctaRef,
    offset: ["start end", "end start"],
  });
  const ctaAuraY = useTransform(ctaScroll, [0, 1], [48, -48]);
  const ctaAuraScale = useTransform(ctaScroll, [0, 0.5, 1], [0.9, 1.08, 0.94]);

  useEffect(() => {
    supabase
      .from("communities")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true })
      .then(({ data }) => {
        setCommunityItems(data || []);
        setLoading(false);
      });
  }, []);

  const handleLinkClick = (link) => {
    if (!link || link === "#") {
      showToast("Coming Soon! Tautan komunitas ini akan segera tersedia.", "info");
      return;
    }
    window.open(link, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] min-h-screen [overflow-x:clip] w-full">
      <ModernNav />
      <ToastComponent />

      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          {/* 1. Editorial Hero & Playable 3D Chess Arena */}
          <section
            ref={heroRef}
            aria-label="Arena Interaktif & Komunitas Catur"
            className="relative isolate overflow-hidden bg-[#0a0a0a] px-4 pt-28 pb-12 sm:px-6 lg:px-8 lg:pt-32 lg:pb-16"
          >
            <div className="relative z-10 mx-auto max-w-[1400px]">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE }}
                className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
              >
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-300 backdrop-blur-md">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]"
                      aria-hidden
                    />
                    <span>Komunitas &amp; Arena Interaktif &middot; Dziths Chess</span>
                  </div>

                  <h1 className="font-instrument-serif font-normal text-[clamp(3rem,6.5vw,5.25rem)] leading-[0.96] tracking-[-0.025em] text-[#fafafa]">
                    Komunitas catur.
                    <br />
                    <span className="italic text-[#B19EEF]">
                      Mainkan &amp; diskusikan.
                    </span>
                  </h1>

                  <p className="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[#a3a3a3] sm:text-lg">
                    Coba langsung arena papan catur 3D interaktif di bawah ini
                    — pecahkan tantangan skakmat 1 langkah atau eksplorasi
                    posisi sebelum bergabung bersama pecatur aktif Indonesia.
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <a
                    href="#platform-komunitas"
                    className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-6 text-[15px] font-medium text-[#0a0a0a] transition-colors duration-200 hover:bg-neutral-200"
                  >
                    <span>Pilih Platform Komunitas</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </a>
                </div>
              </motion.div>

              {/* Playable 3D Interactive Chess Arena */}
              <CommunityChessArena3D />
            </div>

            {/* Parallax Community Notation Ribbon */}
            <div
              aria-hidden="true"
              className="pointer-events-none mt-14 overflow-hidden border-y border-white/[0.05] py-3"
            >
              <motion.div
                style={reduceMotion ? undefined : { x: ribbonX }}
                className="flex whitespace-nowrap font-mono text-xs tracking-[0.2em] text-neutral-500/80"
              >
                <span className="pr-12">{RIBBON_TEXT}</span>
                <span className="pr-12">{RIBBON_TEXT}</span>
                <span className="pr-12">{RIBBON_TEXT}</span>
              </motion.div>
            </div>
          </section>

          {/* 2. Platform Komunitas Live dari Supabase */}
          <section
            id="platform-komunitas"
            ref={platformsRef}
            aria-labelledby="platforms-heading"
            className="scroll-mt-20 bg-[#0a0a0a] px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
          >
            <div className="mx-auto max-w-[1400px]">
              <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#a3a3a3]">
                    Ruang Berkumpul
                  </p>
                  <h2
                    id="platforms-heading"
                    className="mt-2 font-instrument-serif font-normal text-[clamp(2rem,4vw,3.25rem)] leading-none tracking-[-0.02em] text-[#fafafa]"
                  >
                    Pilih platform komunitas
                  </h2>
                </div>
                <p className="max-w-xs text-sm leading-relaxed text-[#a3a3a3]">
                  Temukan teman sparring, diskusi opening, dan ikuti turnamen
                  komunitas secara berkala.
                </p>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-white/[0.06] bg-[#141414] p-7 space-y-5 animate-pulse"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="h-14 w-14 rounded-full bg-white/10" />
                          <div className="space-y-2">
                            <div className="h-5 w-36 rounded bg-white/15" />
                            <div className="h-3.5 w-24 rounded bg-white/10" />
                          </div>
                        </div>
                        <div className="h-6 w-16 rounded-full bg-white/10" />
                      </div>
                      <div className="h-12 w-full rounded bg-white/[0.05]" />
                      <div className="h-11 w-full rounded-full bg-white/10" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {communityItems.map((item, idx) => (
                    <CommunityPlatformCard
                      key={item.id}
                      item={item}
                      index={idx}
                      yParallax={idx % 2 === 0 ? platOddY : platEvenY}
                      reduceMotion={Boolean(reduceMotion)}
                      onJoin={handleLinkClick}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 3. Admin Support Strip with Scroll Parallax */}
          <section
            ref={ctaRef}
            className="relative overflow-hidden border-t border-white/[0.06] bg-[#0a0a0a] px-4 py-20 sm:px-6 lg:px-8"
          >
            <motion.div
              aria-hidden="true"
              style={
                reduceMotion ? undefined : { y: ctaAuraY, scale: ctaAuraScale }
              }
              className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(177,158,239,0.12)_0%,rgba(82,39,255,0.06)_42%,transparent_72%)] blur-2xl"
            />
            <div className="relative z-10 mx-auto flex max-w-[1400px] flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div>
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0a0a0a]/80 px-3.5 py-1 text-xs font-medium text-neutral-300 backdrop-blur-md">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]"
                    aria-hidden
                  />
                  <span>Butuh Bantuan Bergabung?</span>
                </div>
                <h2 className="font-instrument-serif font-normal text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.02em] text-[#fafafa]">
                  Ada pertanyaan tentang komunitas?
                </h2>
                <p className="mt-3 max-w-lg text-[15px] leading-7 text-[#a3a3a3]">
                  Tim admin siap membantumu bergabung ke grup diskusi maupun
                  mendapatkan jadwal sparring dan kelas terbaru.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#fafafa] pr-5 pl-6 text-[15px] font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                  <span>Hubungi Admin</span>
                </a>
                <a
                  href="/class"
                  onClick={(e) => spaNavigate(e, "/class")}
                  className="inline-flex h-12 items-center rounded-full border border-[#262626] px-6 text-[15px] font-medium text-[#fafafa] transition-colors hover:border-[#B19EEF]/40"
                >
                  Lihat Program Kelas
                </a>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </GsapSmoothWrapper>

      <Cart />
    </div>
  );
}

export default Community;
