import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Search,
  Share2,
  User,
  X,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import GsapSmoothWrapper from "../components/common/GsapSmoothWrapper";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import ChessPieceMiniIcon from "../components/reactbits/ChessPieceMiniIcon";
import { supabase } from "../utils/supabase";
import { sanitizeBlogHtml } from "../utils/blogContent";
import fallbackCover from "../assets/chess-bg2.jpg";

const EASE = [0.22, 1, 0.36, 1];

const RIBBON_TEXT =
  "CHESS INSIGHTS  ·  ♔ @dzithschess  ·  OPENING THEORY  ·  ♟ e4  ·  MIDDLEGAME STRATEGY  ·  ♜ d5  ·  TOURNAMENT PREP  ·  ♛ g7";

const PIECE_LABEL_MAP = {
  pawn: "PAWN · OPENING",
  rook: "ROOK · TAKTIK",
  queen: "QUEEN · ENDGAME",
  king: "KING · TURNAMEN",
  bishop: "BISHOP · ANALISIS",
};

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

const goBlog = (href) => {
  window.history.pushState({}, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "instant" });
};

function resolvePostPiece(category = "", index = 0) {
  const c = category.toLowerCase();
  if (c.includes("open") || c.includes("pemula") || c.includes("dasar")) {
    return "pawn";
  }
  if (c.includes("middle") || c.includes("taktik") || c.includes("strategi")) {
    return "rook";
  }
  if (c.includes("end")) {
    return "queen";
  }
  if (
    c.includes("turnamen") ||
    c.includes("master") ||
    c.includes("juara") ||
    c.includes("match")
  ) {
    return "king";
  }
  const fallback = ["bishop", "queen", "rook", "pawn", "king"];
  return fallback[index % fallback.length];
}

function ArticleCard({ post, index, onHoverPost, reduceMotion }) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);
  const miniPiece = resolvePostPiece(post.category, index);

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <motion.article
      ref={cardRef}
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.55,
        ease: EASE,
        delay: Math.min((index % 3) * 0.06, 0.2),
      }}
      onClick={() => goBlog(`/blog/${post.slug}`)}
      onMouseEnter={() => {
        setHovered(true);
        onHoverPost?.(post);
      }}
      onMouseLeave={() => {
        setHovered(false);
        onHoverPost?.(null);
      }}
      onPointerMove={handlePointerMove}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          goBlog(`/blog/${post.slug}`);
        }
      }}
      tabIndex={0}
      role="link"
      className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141414]/90 transition-colors duration-300 hover:border-[#B19EEF]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B19EEF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), rgba(177, 158, 239, 0.13), transparent 70%)",
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="relative h-52 overflow-hidden border-b border-white/[0.06] bg-[#110d1e]">
          <img
            src={post.cover || fallbackCover}
            alt={post.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0a0a0a]/85 to-transparent"
          />
          {post.category && (
            <div className="absolute bottom-3 left-3 z-10">
              <span className="rounded-full border border-white/15 bg-[#0a0a0a]/80 px-2.5 py-0.5 text-[11px] font-medium text-neutral-200 backdrop-blur-md">
                {post.category}
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-3 right-3 z-10 h-9 w-9 transition-transform duration-300 ${
              hovered
                ? "scale-110 drop-shadow-[0_0_12px_rgba(177,158,239,0.5)]"
                : "drop-shadow-[0_0_8px_rgba(10,10,10,0.85)]"
            }`}
          >
            <ChessPieceMiniIcon piece={miniPiece} hovered={hovered} />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
                {fmtDate(post.published_at)}
              </span>
              <span className="text-neutral-600">&middot;</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
                {post.read_time} mnt
              </span>
            </div>

            <h3 className="font-instrument-serif font-normal text-[1.55rem] leading-[1.15] tracking-[-0.01em] text-[#fafafa] line-clamp-2 transition-colors group-hover:text-[#B19EEF]">
              {post.title}
            </h3>

            <p className="mt-2.5 text-sm leading-relaxed text-[#a3a3a3] line-clamp-3">
              {post.excerpt}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs">
            <span className="text-neutral-400">{post.author}</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#fafafa] transition-transform group-hover:translate-x-0.5">
              <span>Baca Artikel</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function BlogReader({ slug, posts, loading }) {
  const reduceMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const activePost = useMemo(
    () => posts.find((p) => p.slug === slug) || null,
    [posts, slug]
  );

  const relatedPosts = useMemo(
    () =>
      activePost
        ? posts.filter((p) => p.id !== activePost.id).slice(0, 3)
        : [],
    [posts, activePost]
  );

  const handleShare = async (post) => {
    const url = window.location.origin + `/blog/${post.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title, text: post.excerpt, url });
        return;
      } catch {
        // fallback clipboard
      }
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] min-h-screen [overflow-x:clip] w-full">
      <ModernNav />

      {/* Top Reading Progress Bar */}
      <motion.div
        aria-hidden="true"
        style={reduceMotion ? undefined : { scaleX }}
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[#5227FF] via-[#B19EEF] to-white"
      />

      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          <div className="mx-auto max-w-4xl px-4 pt-28 pb-24 sm:px-6 lg:pt-32">
            <button
              type="button"
              onClick={() => goBlog("/blog")}
              className="mb-8 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs font-medium text-neutral-300 transition-colors hover:border-[#B19EEF]/40 hover:bg-white/[0.1] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              <span>Kembali ke Daftar Blog</span>
            </button>

            {loading ? (
              <div className="space-y-6 animate-pulse">
                <div className="h-6 w-28 rounded-full bg-white/10" />
                <div className="h-12 w-3/4 rounded-xl bg-white/15" />
                <div className="h-4 w-1/2 rounded bg-white/10" />
                <div className="aspect-video w-full rounded-2xl bg-white/10" />
                <div className="space-y-3 pt-4">
                  <div className="h-4 w-full rounded bg-white/10" />
                  <div className="h-4 w-full rounded bg-white/10" />
                  <div className="h-4 w-5/6 rounded bg-white/10" />
                </div>
              </div>
            ) : !activePost ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#141414] p-12 text-center">
                <BookOpen
                  className="mx-auto mb-3 h-10 w-10 text-neutral-500"
                  aria-hidden
                />
                <h2 className="font-instrument-serif text-3xl text-[#fafafa]">
                  Artikel Tidak Ditemukan
                </h2>
                <p className="mt-2 text-sm text-[#a3a3a3]">
                  Artikel yang Anda cari mungkin sudah dihapus atau belum
                  diterbitkan.
                </p>
                <button
                  type="button"
                  onClick={() => goBlog("/blog")}
                  className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                >
                  Lihat Semua Artikel
                </button>
              </div>
            ) : (
              <article>
                <div className="mb-5 flex flex-wrap items-center gap-3 text-xs text-[#a3a3a3]">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/15 px-3 py-1 font-medium text-[#fafafa]">
                    <span className="h-5 w-5" aria-hidden="true">
                      <ChessPieceMiniIcon
                        piece={resolvePostPiece(activePost.category, 0)}
                      />
                    </span>
                    <span>{activePost.category}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Calendar
                      className="h-3.5 w-3.5 text-[#B19EEF]"
                      aria-hidden
                    />
                    {fmtDate(activePost.published_at)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Clock
                      className="h-3.5 w-3.5 text-[#B19EEF]"
                      aria-hidden
                    />
                    {activePost.read_time} menit baca
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <User
                      className="h-3.5 w-3.5 text-[#B19EEF]"
                      aria-hidden
                    />
                    {activePost.author}
                  </span>
                </div>

                <h1 className="font-instrument-serif font-normal text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] tracking-[-0.02em] text-[#fafafa] text-balance">
                  {activePost.title}
                </h1>

                {activePost.excerpt && (
                  <p className="mt-6 border-l-2 border-[#B19EEF] pl-4 text-base leading-relaxed text-neutral-300 sm:text-lg">
                    {activePost.excerpt}
                  </p>
                )}

                <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141414] aspect-video">
                  <img
                    src={activePost.cover || fallbackCover}
                    alt={activePost.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div
                  className="blog-prose mt-8 rounded-2xl border border-white/[0.08] bg-[#141414]/75 p-6 text-base sm:p-10 sm:text-lg"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeBlogHtml(activePost.content),
                  }}
                />

                {/* Author & Share Strip */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="h-11 w-11 shrink-0"
                    >
                      <ChessPieceMiniIcon piece="king" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#fafafa]">
                        {activePost.author}
                      </div>
                      <div className="text-xs text-[#a3a3a3]">
                        Dziths Chess Academy
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleShare(activePost)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-[#fafafa] transition-colors hover:border-[#B19EEF]/40 hover:bg-white/[0.1]"
                  >
                    {copied ? (
                      <Check
                        className="h-3.5 w-3.5 text-emerald-400"
                        aria-hidden
                      />
                    ) : (
                      <Share2
                        className="h-3.5 w-3.5 text-[#B19EEF]"
                        aria-hidden
                      />
                    )}
                    <span>{copied ? "Link Tersalin!" : "Bagikan Artikel"}</span>
                  </button>
                </div>

                {/* Related Articles */}
                {relatedPosts.length > 0 && (
                  <div className="mt-20 border-t border-white/[0.08] pt-12">
                    <h2 className="font-instrument-serif text-3xl text-[#fafafa] mb-6">
                      Artikel Lainnya
                    </h2>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                      {relatedPosts.map((rp) => (
                        <button
                          key={rp.id}
                          type="button"
                          onClick={() => goBlog(`/blog/${rp.slug}`)}
                          className="group cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141414] text-left transition-colors hover:border-[#B19EEF]/40"
                        >
                          <div className="h-40 overflow-hidden border-b border-white/[0.06] bg-[#110d1e]">
                            <img
                              src={rp.cover || fallbackCover}
                              alt={rp.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="p-4">
                            {rp.category && (
                              <span className="font-mono text-[11px] uppercase tracking-wider text-[#B19EEF]">
                                {rp.category}
                              </span>
                            )}
                            <h3 className="mt-1 font-instrument-serif text-xl leading-snug text-[#fafafa] line-clamp-2 transition-colors group-hover:text-[#B19EEF]">
                              {rp.title}
                            </h3>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            )}
          </div>
        </main>
        <Footer />
      </GsapSmoothWrapper>

      <Cart />
    </div>
  );
}

function BlogList({ posts, loading }) {
  const reduceMotion = useReducedMotion();
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("All");
  const [hoveredPost, setHoveredPost] = useState(null);
  const [featuredHovered, setFeaturedHovered] = useState(false);

  const heroRef = useRef(null);
  const featuredRef = useRef(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroAuraY = useTransform(heroScroll, [0, 1], [0, 90]);
  const ribbonX = useTransform(heroScroll, [0, 1], ["-6%", "5%"]);

  const categories = useMemo(
    () => ["All", ...new Set(posts.map((p) => p.category).filter(Boolean))],
    [posts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter(
      (p) =>
        (selectedCat === "All" || p.category === selectedCat) &&
        (!q ||
          `${p.title} ${p.excerpt} ${p.category} ${p.author}`
            .toLowerCase()
            .includes(q))
    );
  }, [posts, search, selectedCat]);

  const featuredPost = filtered[0] || null;
  const gridPosts = featuredPost ? filtered.slice(1) : [];

  const activeHeroPiece = hoveredPost
    ? resolvePostPiece(hoveredPost.category, 0)
    : selectedCat === "All"
      ? "queen"
      : resolvePostPiece(selectedCat, 0);

  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] min-h-screen [overflow-x:clip] w-full">
      <ModernNav />

      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          {/* 1. Editorial Split 3D Journal Hero */}
          <section
            ref={heroRef}
            aria-label="Header Blog & Artikel Catur"
            className="relative isolate overflow-hidden bg-[#0a0a0a] px-4 pt-28 pb-12 sm:px-6 lg:px-8 lg:pt-32 lg:pb-16"
          >
            <motion.div
              aria-hidden="true"
              style={reduceMotion ? undefined : { y: heroAuraY }}
              className="pointer-events-none absolute right-[8%] top-16 h-[420px] w-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(177,158,239,0.14)_0%,rgba(82,39,255,0.06)_45%,transparent_72%)] blur-2xl"
            />

            <div className="relative z-10 mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: EASE }}
              >
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-300 backdrop-blur-md">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]"
                    aria-hidden
                  />
                  <span>Jurnal &amp; Analisis &middot; CM Dziththauly Ramadhan</span>
                </div>

                <h1 className="font-instrument-serif font-normal text-[clamp(3rem,6.5vw,5.25rem)] leading-[0.96] tracking-[-0.025em] text-[#fafafa] text-balance">
                  Blog &amp; wawasan.
                  <br />
                  <span className="italic text-[#B19EEF]">
                    Di balik setiap langkah.
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-pretty text-[15px] leading-relaxed text-[#a3a3a3] sm:text-lg">
                  Pelajari teori pembukaan, taktik middlegame, teknik endgame,
                  serta catatan persiapan turnamen langsung dari Coach CM Dziths.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#daftar-artikel"
                    className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-6 text-[15px] font-medium text-[#0a0a0a] transition-colors duration-200 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span>Jelajahi Artikel</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </a>

                  <div className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.05] py-2.5 pr-4 pl-3.5 text-[13px] text-[#a3a3a3] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]" />
                    <span>
                      {loading
                        ? "Memuat artikel..."
                        : `${posts.length} artikel diterbitkan`}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Right Interactive 3D Chess Piece Stage */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, ease: EASE, delay: 0.08 }}
                className="flex flex-col items-center"
              >
                <div className="h-[260px] w-[260px] sm:h-[320px] sm:w-[320px] lg:h-[380px] lg:w-[380px]">
                  <ChessPiece3D
                    piece={activeHeroPiece}
                    speed={0.38}
                    cursorInteraction={true}
                    dragToSpin={true}
                    className="h-full w-full"
                  />
                </div>
                <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-400">
                  {PIECE_LABEL_MAP[activeHeroPiece] || "QUEEN · ANALISIS"}
                </span>
              </motion.div>
            </div>

            {/* Parallax Journal Notation Ribbon */}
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

          {/* 2. Toolbar Filter + Featured Lead + Grid Artikel */}
          <section
            id="daftar-artikel"
            aria-label="Daftar Artikel Blog"
            className="scroll-mt-20 bg-[#0a0a0a] px-4 pt-6 pb-24 sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-[1400px]">
              {/* Search & Animated Category Filter Toolbar */}
              <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-8 md:flex-row md:items-center md:justify-between">
                <div
                  role="radiogroup"
                  aria-label="Filter kategori artikel"
                  className="inline-flex flex-wrap items-center rounded-full bg-neutral-900 p-1"
                >
                  {categories.map((cat) => {
                    const active = selectedCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedCat(cat)}
                        className="relative inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-xs font-medium sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        {active && (
                          <motion.span
                            layoutId="blog-cat-pill"
                            transition={{
                              duration: reduceMotion ? 0 : 0.35,
                              ease: EASE,
                            }}
                            className="absolute inset-0 rounded-full border border-neutral-700 bg-neutral-800"
                          />
                        )}
                        <span
                          className={`relative whitespace-nowrap transition-colors ${
                            active
                              ? "text-[#fafafa]"
                              : "text-neutral-400 hover:text-neutral-200"
                          }`}
                        >
                          {cat === "All" ? "Semua" : cat}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full md:max-w-sm">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#a3a3a3]"
                    aria-hidden
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari artikel, topik, atau penulis..."
                    aria-label="Cari artikel catur"
                    className="h-11 w-full rounded-full border border-neutral-800 bg-[#141414] pr-10 pl-11 text-sm text-[#fafafa] placeholder:text-[#a3a3a3] transition-colors focus:border-[#B19EEF]/60 focus:outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Bersihkan pencarian"
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-[#a3a3a3] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Loading Skeleton */}
              {loading ? (
                <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#141414] animate-pulse"
                    >
                      <div className="h-52 bg-white/[0.05]" />
                      <div className="space-y-3 p-6">
                        <div className="h-4 w-24 rounded-full bg-white/10" />
                        <div className="h-6 w-4/5 rounded-lg bg-white/15" />
                        <div className="h-14 w-full rounded-lg bg-white/[0.05]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#141414] p-12 text-center">
                  <BookOpen
                    className="mx-auto mb-3 h-10 w-10 text-neutral-500"
                    aria-hidden
                  />
                  <h2 className="font-instrument-serif text-2xl text-[#fafafa]">
                    Belum Ada Artikel
                  </h2>
                  <p className="mt-1.5 text-sm text-[#a3a3a3]">
                    Tidak ada artikel yang cocok dengan pencarian atau kategori
                    yang dipilih.
                  </p>
                  {(search || selectedCat !== "All") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setSelectedCat("All");
                      }}
                      className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-10 space-y-10">
                  {/* Featured Lead Card */}
                  {featuredPost && (
                    <motion.article
                      ref={featuredRef}
                      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.65, ease: EASE }}
                      onClick={() => goBlog(`/blog/${featuredPost.slug}`)}
                      onMouseEnter={() => {
                        setFeaturedHovered(true);
                        setHoveredPost(featuredPost);
                      }}
                      onMouseLeave={() => {
                        setFeaturedHovered(false);
                        setHoveredPost(null);
                      }}
                      onPointerMove={(e) => {
                        const el = featuredRef.current;
                        if (!el) return;
                        const rect = el.getBoundingClientRect();
                        el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
                        el.style.setProperty("--my", `${e.clientY - rect.top}px`);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          goBlog(`/blog/${featuredPost.slug}`);
                        }
                      }}
                      tabIndex={0}
                      role="link"
                      className="group relative grid cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141414]/90 transition-colors duration-300 hover:border-[#B19EEF]/40 lg:grid-cols-[1.2fr_1fr] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B19EEF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        style={{
                          background:
                            "radial-gradient(360px circle at var(--mx, 50%) var(--my, 40%), rgba(177, 158, 239, 0.14), transparent 70%)",
                        }}
                      />

                      <div className="relative z-10 min-h-[260px] overflow-hidden border-b border-white/[0.06] bg-[#110d1e] lg:min-h-[340px] lg:border-r lg:border-b-0">
                        <img
                          src={featuredPost.cover || fallbackCover}
                          alt={featuredPost.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a0a0a]/85 to-transparent"
                        />
                        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                          <span className="rounded-full bg-[#B19EEF] px-3 py-1 text-[11px] font-semibold text-[#0a0a0a]">
                            Artikel Terbaru
                          </span>
                          {featuredPost.category && (
                            <span className="rounded-full border border-white/15 bg-[#0a0a0a]/80 px-3 py-1 text-[11px] font-medium text-neutral-200 backdrop-blur-md">
                              {featuredPost.category}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:p-10">
                        <div>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-neutral-400">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar
                                  className="h-3.5 w-3.5 text-[#B19EEF]"
                                  aria-hidden
                                />
                                {fmtDate(featuredPost.published_at)}
                              </span>
                              <span className="text-neutral-600">&middot;</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock
                                  className="h-3.5 w-3.5 text-[#B19EEF]"
                                  aria-hidden
                                />
                                {featuredPost.read_time} mnt baca
                              </span>
                            </div>

                            <div
                              aria-hidden="true"
                              className={`h-11 w-11 shrink-0 transition-transform duration-300 ${
                                featuredHovered
                                  ? "scale-110 drop-shadow-[0_0_14px_rgba(177,158,239,0.5)]"
                                  : "drop-shadow-[0_0_8px_rgba(177,158,239,0.2)]"
                              }`}
                            >
                              <ChessPieceMiniIcon
                                piece={resolvePostPiece(
                                  featuredPost.category,
                                  0
                                )}
                                hovered={featuredHovered}
                              />
                            </div>
                          </div>

                          <h2 className="mt-4 font-instrument-serif font-normal text-[clamp(1.85rem,3vw,2.65rem)] leading-[1.08] tracking-[-0.015em] text-[#fafafa] transition-colors group-hover:text-[#B19EEF]">
                            {featuredPost.title}
                          </h2>

                          <p className="mt-3 text-sm leading-relaxed text-[#a3a3a3] sm:text-base line-clamp-3">
                            {featuredPost.excerpt}
                          </p>
                        </div>

                        <div className="mt-8 flex items-center justify-between border-t border-white/[0.06] pt-5">
                          <span className="text-xs text-neutral-400">
                            Ditulis oleh {featuredPost.author}
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full bg-[#fafafa] px-4 py-2 text-xs font-medium text-[#0a0a0a] transition-colors group-hover:bg-neutral-200">
                            <span>Baca Selengkapnya</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  )}

                  {/* Editorial 3-Column Grid */}
                  {gridPosts.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {gridPosts.map((post, idx) => (
                        <ArticleCard
                          key={post.id}
                          post={post}
                          index={idx + 1}
                          onHoverPost={setHoveredPost}
                          reduceMotion={Boolean(reduceMotion)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </main>
        <Footer />
      </GsapSmoothWrapper>

      <Cart />
    </div>
  );
}

function Blog({ slug }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase
      .from("blogs")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .order("id", { ascending: false })
      .then(({ data }) => {
        setPosts(data || []);
        setLoading(false);
      });
  }, []);

  if (slug) {
    return <BlogReader slug={slug} posts={posts} loading={loading} />;
  }

  return <BlogList posts={posts} loading={loading} />;
}

export default Blog;
