import { useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, Instagram, Twitch, Youtube } from "lucide-react";
import ChessPieceMiniIcon from "../reactbits/ChessPieceMiniIcon";
import { useSiteSettings } from "../../hooks/useSiteSettings";

const EASE = [0.22, 1, 0.36, 1];

function TikTokIcon({ className = "h-4 w-4", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

const PLATFORM_META = [
  {
    id: "youtube",
    name: "YouTube",
    urlKey: "youtube_url",
    handleKey: "youtube_handle",
    defaultHandle: "@dzithschess",
    defaultHref: "https://www.youtube.com/@dzithschess",
    square: "e4",
    piece: "king",
    badge: "Video Analisis",
    description:
      "Analisis partai turnamen, repertoar opening, dan video tutorial catur terstruktur.",
    icon: Youtube,
  },
  {
    id: "instagram",
    name: "Instagram",
    urlKey: "instagram_url",
    handleKey: "instagram_handle",
    defaultHandle: "@dzithschess",
    defaultHref: "https://www.instagram.com/dzithschess",
    square: "d5",
    piece: "queen",
    badge: "Taktik & Reels",
    description:
      "Reels taktik kilat, highlight turnamen resmi, dan update harian di balik papan.",
    icon: Instagram,
  },
  {
    id: "twitch",
    name: "Twitch",
    urlKey: "twitch_url",
    handleKey: "twitch_handle",
    defaultHandle: "cmdziths",
    defaultHref: "https://www.twitch.tv/cmdziths",
    square: "g1",
    piece: "rook",
    badge: "Live Streaming",
    description:
      "Live streaming tanding blitz, sparring komunitas, dan bedah posisi secara real-time.",
    icon: Twitch,
  },
  {
    id: "tiktok",
    name: "TikTok",
    urlKey: "tiktok_url",
    handleKey: "tiktok_handle",
    defaultHandle: "@dziths",
    defaultHref: "https://www.tiktok.com/@dziths",
    square: "c4",
    piece: "bishop",
    badge: "Tips Eksklusif",
    description:
      "Tips singkat catur modern, jebakan opening populer, dan pola skakmat cepat.",
    icon: TikTokIcon,
  },
];

function PlatformCard({ platform, index, yParallax, reduceMotion }) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);
  const Icon = platform.icon;

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      style={reduceMotion ? undefined : { y: yParallax }}
      className="h-full will-change-transform"
    >
      <motion.a
        ref={cardRef}
        href={platform.href}
        target="_blank"
        rel="noopener noreferrer"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: EASE, delay: index * 0.07 }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onPointerMove={handlePointerMove}
        className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141414]/90 p-6 transition-colors duration-300 hover:border-[#B19EEF]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B19EEF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
      >
        {/* Cursor spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), rgba(177, 158, 239, 0.14), transparent 70%)",
          }}
        />

        <div className="relative z-10">
          {/* Top bar: platform icon + chessboard square coordinate */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-neutral-300 transition-colors duration-300 group-hover:border-[#B19EEF]/30 group-hover:text-white">
              <Icon className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
              <span>{platform.badge}</span>
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 transition-colors duration-300 group-hover:text-[#B19EEF]">
              {platform.square}
            </span>
          </div>

          {/* Floating 3D Chess Piece with Orbital Rings */}
          <div className="my-6 flex items-center justify-center">
            <div
              aria-hidden="true"
              className={`h-24 w-24 transition-transform duration-300 ${
                hovered
                  ? "scale-110 drop-shadow-[0_0_20px_rgba(177,158,239,0.45)]"
                  : "drop-shadow-[0_0_10px_rgba(177,158,239,0.2)]"
              }`}
            >
              <ChessPieceMiniIcon piece={platform.piece} hovered={hovered} />
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xl font-medium tracking-tight text-[#fafafa]">
              {platform.name}
            </h3>
            <span className="font-mono text-xs text-[#B19EEF]">
              {platform.handle}
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-[#a3a3a3]">
            {platform.description}
          </p>
        </div>

        <div className="relative z-10 mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs font-medium text-neutral-300 transition-colors duration-300 group-hover:text-white">
          <span>Kunjungi {platform.name}</span>
          <ArrowUpRight
            className="h-4 w-4 text-[#B19EEF] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden
          />
        </div>
      </motion.a>
    </motion.div>
  );
}

export function Content() {
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const settings = useSiteSettings();

  const platforms = PLATFORM_META.map((item) => ({
    ...item,
    href: settings[item.urlKey]?.trim() || item.defaultHref,
    handle: settings[item.handleKey]?.trim() || item.defaultHandle,
  }));

  const notationRibbon = `1. e4 e5  ·  ♔ ${platforms[0].handle}  ·  2. Nf3 Nc6  ·  ♕ ${platforms[1].handle}  ·  3. Bb5 a6  ·  ♖ ${platforms[2].handle}  ·  4. Ba4 Nf6  ·  ♗ ${platforms[3].handle}`;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 26,
    mass: 0.4,
  });

  const ribbonX = useTransform(smoothProgress, [0, 1], ["-8%", "6%"]);
  const auraY = useTransform(smoothProgress, [0, 1], [60, -60]);
  const auraScale = useTransform(smoothProgress, [0, 0.5, 1], [0.9, 1.08, 0.94]);
  const yOdd = useTransform(smoothProgress, [0, 0.5, 1], [24, 0, -14]);
  const yEven = useTransform(smoothProgress, [0, 0.5, 1], [48, 0, -28]);

  return (
    <section
      ref={sectionRef}
      id="content"
      aria-labelledby="content-heading"
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#0a0a0a] px-4 py-24 text-[#fafafa] sm:px-6 sm:py-28 lg:px-8 lg:py-32"
    >
      {/* Moving Radial Violet Aura */}
      <motion.div
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: auraY, scale: auraScale }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(177,158,239,0.12)_0%,rgba(82,39,255,0.06)_38%,transparent_72%)] blur-2xl"
      />

      {/* Parallax Chess Notation Ribbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none mb-12 overflow-hidden border-y border-white/[0.05] py-3"
      >
        <motion.div
          style={reduceMotion ? undefined : { x: ribbonX }}
          className="flex whitespace-nowrap font-mono text-xs tracking-[0.2em] text-neutral-500/80"
        >
          <span className="pr-12">{notationRibbon}</span>
          <span className="pr-12">{notationRibbon}</span>
          <span className="pr-12">{notationRibbon}</span>
        </motion.div>
      </div>

      <div className="relative z-10 mx-auto max-w-[1400px]">
        {/* Editorial Header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0a0a0a]/80 px-3.5 py-1.5 text-xs font-medium text-neutral-300 backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]"
              aria-hidden
            />
            <span>Komunitas &amp; Media · Multi-Platform</span>
          </div>

          <h2
            id="content-heading"
            className="mt-5 font-instrument-serif font-normal text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.03] tracking-[-0.025em] text-balance text-[#fafafa]"
          >
            Ikuti Perjalanan Catur{" "}
            <span className="text-[#B19EEF]">Dziths</span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#a3a3a3] sm:text-base">
            Jangan lewatkan konten terbaru, live streaming, tips eksklusif, dan
            update dari dunia catur professional. Bergabunglah dengan komunitas
            pecinta catur yang terus berkembang di berbagai platform.
          </p>
        </motion.div>

        {/* Staggered Parallax 4-Platform Grid */}
        <div className="mt-14 grid grid-cols-1 gap-5 sm:mt-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {platforms.map((platform, index) => (
            <PlatformCard
              key={platform.id}
              platform={platform}
              index={index}
              yParallax={index % 2 === 0 ? yOdd : yEven}
              reduceMotion={Boolean(reduceMotion)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Content;
