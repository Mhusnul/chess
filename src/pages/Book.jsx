import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  Search,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import GsapSmoothWrapper from "../components/common/GsapSmoothWrapper";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import ChessPieceMiniIcon from "../components/reactbits/ChessPieceMiniIcon";
import useBooks from "../hooks/useBooks.js";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { usePublicReviews } from "../hooks/useReviews";
import VerifiedReviewsSection from "../components/section/VerifiedReviewsSection";
import useCartStore from "../store/cartStore";
import useToast from "../hooks/useToast.jsx";

const EASE = [0.22, 1, 0.36, 1];

const BOOK_TYPES = [
  {
    id: "beginner",
    name: "Opening",
    title: "Buku Pemula",
    description:
      "Untuk pemula yang ingin menguasai prinsip pembukaan catur secara terstruktur.",
    filterCategory: "Opening",
    piece: "pawn",
    square: "e4",
  },
  {
    id: "intermediate",
    name: "Middlegame",
    title: "Buku Menengah",
    description:
      "Untuk pemain yang ingin mempertajam taktik, struktur pion, & kombinasi.",
    filterCategory: "Middlegame",
    piece: "rook",
    square: "d5",
  },
  {
    id: "pro",
    name: "Endgame",
    title: "Buku Profesional",
    description:
      "Untuk menguasai teknik endgame presisi & strategi tingkat lanjut.",
    filterCategory: "Endgame",
    piece: "queen",
    square: "g7",
  },
  {
    id: "exclusive",
    name: "All Catalog",
    title: "Semua Koleksi",
    description:
      "Akses seluruh koleksi buku & e-book kurasi CM Dziththauly Ramadhan.",
    filterCategory: "All",
    piece: "bishop",
    square: "a1",
  },
];

const HERO_PIECE_OPTIONS = [
  { piece: "bishop", label: "Bishop · Katalog", category: "All" },
  { piece: "pawn", label: "Pawn · Opening", category: "Opening" },
  { piece: "rook", label: "Rook · Middlegame", category: "Middlegame" },
  { piece: "queen", label: "Queen · Endgame", category: "Endgame" },
];

const PIECE_LABEL_MAP = {
  pawn: "PAWN · OPENING",
  rook: "ROOK · MIDDLEGAME",
  queen: "QUEEN · ENDGAME",
  bishop: "BISHOP · KURASI PUSTAKA",
};

const RIBBON_TEXT =
  "OPENING REPERTOIRE  ·  ♟ e4  ·  MIDDLEGAME TACTICS  ·  ♜ d5  ·  ENDGAME MASTERY  ·  ♛ g7  ·  CHESS LIBRARY  ·  ♝ a1";

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

function resolveBookPiece(category = "", index = 0) {
  const c = category.toLowerCase();
  if (c.includes("open") || c.includes("pemula") || c.includes("dasar")) {
    return "pawn";
  }
  if (c.includes("middle") || c.includes("taktik") || c.includes("menengah")) {
    return "rook";
  }
  if (c.includes("end") || c.includes("pro") || c.includes("lanjut")) {
    return "queen";
  }
  const fallback = ["bishop", "pawn", "rook", "queen"];
  return fallback[index % fallback.length];
}

function formatPrice(price) {
  const numericPrice = parseInt(price, 10) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(numericPrice);
}

function CategoryBentoCard({
  bookType,
  count,
  isSelected,
  onSelect,
  yParallax,
  reduceMotion,
}) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);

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
      <button
        ref={cardRef}
        type="button"
        onClick={() => onSelect(bookType)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onPointerMove={handlePointerMove}
        aria-pressed={isSelected}
        className={`group relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-6 text-left transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B19EEF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] ${
          isSelected
            ? "border-[#B19EEF]/50 bg-[#141414]"
            : "border-white/[0.08] bg-[#141414]/85 hover:border-[#B19EEF]/35"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), rgba(177, 158, 239, 0.14), transparent 70%)",
          }}
        />

        <div className="relative z-10 w-full">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B19EEF]">
              {bookType.name}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 transition-colors group-hover:text-[#B19EEF]">
              {bookType.square} · {count} judul
            </span>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div
              aria-hidden="true"
              className={`h-20 w-20 transition-transform duration-300 ${
                hovered || isSelected
                  ? "scale-110 drop-shadow-[0_0_18px_rgba(177,158,239,0.45)]"
                  : "drop-shadow-[0_0_10px_rgba(177,158,239,0.2)]"
              }`}
            >
              <ChessPieceMiniIcon
                piece={bookType.piece}
                hovered={hovered || isSelected}
              />
            </div>
          </div>

          <h3 className="font-instrument-serif text-[1.85rem] leading-none tracking-[-0.015em] text-[#fafafa]">
            {bookType.title}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[#a3a3a3]">
            {bookType.description}
          </p>
        </div>

        <div className="relative z-10 mt-6 flex w-full items-center justify-between border-t border-white/[0.06] pt-4 text-xs font-medium text-neutral-300 transition-colors group-hover:text-white">
          <span>{isSelected ? "Kategori Aktif" : "Lihat Kategori"}</span>
          <ArrowUpRight
            className={`h-4 w-4 transition-transform duration-300 ${
              isSelected
                ? "text-[#B19EEF]"
                : "text-neutral-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#B19EEF]"
            }`}
            aria-hidden
          />
        </div>
      </button>
    </motion.div>
  );
}

function Book() {
  const { books: sheetsBooks, loading, error, refetch } = useBooks();
  const settings = useSiteSettings();
  const {
    reviews: bookReviews,
    loading: reviewsLoading,
    statsByItemId: bookRatings,
    summary: bookReviewSummary,
    refetch: refetchBookReviews,
  } = usePublicReviews("book");
  const { addToCart, getItemQuantity } = useCartStore();
  const { showToast, ToastComponent } = useToast();
  const reduceMotion = useReducedMotion();

  const [searchTerm, setSearchTerm] = useState("");
  const [imageErrors, setImageErrors] = useState({});
  const [expandedCards, setExpandedCards] = useState(new Set());
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBookType, setSelectedBookType] = useState(null);
  const [heroPiece, setHeroPiece] = useState("bishop");
  const [hoveredBookId, setHoveredBookId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const booksPerPage = 12;

  const heroRef = useRef(null);
  const categorySectionRef = useRef(null);
  const ctaRef = useRef(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroAuraY = useTransform(heroScroll, [0, 1], [0, 90]);
  const ribbonX = useTransform(heroScroll, [0, 1], ["-6%", "5%"]);

  const { scrollYProgress: catScroll } = useScroll({
    target: categorySectionRef,
    offset: ["start end", "end start"],
  });
  const smoothCatScroll = useSpring(catScroll, {
    stiffness: 90,
    damping: 26,
    mass: 0.4,
  });
  const catOddY = useTransform(smoothCatScroll, [0, 0.5, 1], [20, 0, -12]);
  const catEvenY = useTransform(smoothCatScroll, [0, 0.5, 1], [40, 0, -24]);

  const { scrollYProgress: ctaScroll } = useScroll({
    target: ctaRef,
    offset: ["start end", "end start"],
  });
  const ctaAuraY = useTransform(ctaScroll, [0, 1], [48, -48]);
  const ctaAuraScale = useTransform(ctaScroll, [0, 0.5, 1], [0.9, 1.08, 0.94]);

  useEffect(() => {
    sheetsBooks.forEach((book) => {
      if (book.cover) {
        const img = new Image();
        img.src = book.cover;
      }
    });
  }, [sheetsBooks]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const countsByCategory = useMemo(() => {
    const map = {};
    for (const b of sheetsBooks) {
      const key = (b.category || "").toString().trim();
      if (key) {
        map[key] = (map[key] || 0) + 1;
      }
    }
    return map;
  }, [sheetsBooks]);

  const categoryTabs = useMemo(() => {
    const base = ["Opening", "Middlegame", "Endgame"];
    const present = new Set(Object.keys(countsByCategory));
    const ordered = base.filter((c) => present.has(c));
    for (const c of present) {
      if (!ordered.includes(c)) ordered.push(c);
    }
    return ["All", ...ordered];
  }, [countsByCategory]);

  const filteredBooks = useMemo(() => {
    let filtered = sheetsBooks || [];

    if (selectedCategory && selectedCategory !== "All") {
      filtered = filtered.filter(
        (book) => (book.category || "").toString() === selectedCategory
      );
    }

    if (searchTerm.trim()) {
      const searchLower = searchTerm.trim().toLowerCase();
      filtered = filtered.filter(
        (book) =>
          (book.title && book.title.toLowerCase().includes(searchLower)) ||
          (book.deskripsi &&
            book.deskripsi.toLowerCase().includes(searchLower)) ||
          (book.bahasa && book.bahasa.toLowerCase().includes(searchLower)) ||
          (book.category && book.category.toLowerCase().includes(searchLower))
      );
    }

    return filtered;
  }, [searchTerm, sheetsBooks, selectedCategory]);

  const totalPages = Math.ceil(filteredBooks.length / booksPerPage);
  const startIndex = (currentPage - 1) * booksPerPage;
  const endIndex = startIndex + booksPerPage;
  const currentBooks = filteredBooks.slice(startIndex, endIndex);

  const handleSelectBookType = (bookType) => {
    setSelectedBookType(bookType);
    setSelectedCategory(bookType.filterCategory);
    setHeroPiece(bookType.piece);
    setCurrentPage(1);
    setTimeout(() => {
      document
        .querySelector("[data-books-section]")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 90);
  };

  const handleSelectCategoryTab = (cat) => {
    setSelectedCategory(cat);
    const matched = BOOK_TYPES.find((bt) => bt.filterCategory === cat);
    setSelectedBookType(matched || null);
    if (cat === "All") {
      setHeroPiece("bishop");
    } else {
      setHeroPiece(matched?.piece || resolveBookPiece(cat, 0));
    }
  };

  const toggleExpand = (bookId) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(bookId)) next.delete(bookId);
      else next.add(bookId);
      return next;
    });
  };

  const handleAddToCart = (book) => {
    const price = parseInt(book.price, 10) || 0;
    const cartBook = {
      id: book.id,
      title: book.title,
      price,
      img: book.cover || "/placeholder-book.jpg",
      desc: book.deskripsi || "Deskripsi akan segera tersedia.",
      author: "Chess Academy",
    };

    addToCart(cartBook);
    showToast(`"${book.title}" ditambahkan ke keranjang!`, "success");
  };

  const goToPage = (page) => {
    setCurrentPage(page);
    document
      .querySelector("[data-books-section]")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const goToPrevious = () => {
    if (currentPage > 1) goToPage(currentPage - 1);
  };

  const goToNext = () => {
    if (currentPage < totalPages) goToPage(currentPage + 1);
  };

  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] min-h-screen [overflow-x:clip] w-full">
      <ModernNav />
      <ToastComponent />

      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          {/* 1. Editorial Split 3D Library Hero */}
          <section
            ref={heroRef}
            aria-label="Header Perpustakaan Buku Catur"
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
                  <span>Perpustakaan Digital &middot; Kurasi CM Dziths</span>
                </div>

                <h1 className="font-instrument-serif font-normal text-[clamp(3rem,6.5vw,5.25rem)] leading-[0.96] tracking-[-0.025em] text-[#fafafa] text-balance">
                  Koleksi buku catur.
                  <br />
                  <span className="italic text-[#B19EEF]">
                    Dari opening hingga endgame.
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-pretty text-[15px] leading-relaxed text-[#a3a3a3] sm:text-lg">
                  Temukan buku dan e-book terbaik susunan CM Dziththauly
                  Ramadhan untuk memperdalam repertoar pembukaan, ketajaman
                  taktik middlegame, dan teknik endgame.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href="#katalog-buku"
                    className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-6 text-[15px] font-medium text-[#0a0a0a] transition-colors duration-200 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span>Jelajahi Katalog</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </a>
                  <a
                    href="#kategori-buku"
                    className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full bg-white/[0.07] px-6 text-[15px] font-medium text-[#fafafa] transition-colors duration-200 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Pilih Kategori
                  </a>
                </div>

                <div className="mt-9 inline-flex items-center gap-2.5 rounded-full bg-white/[0.05] py-2 pr-4 pl-3 text-[13px] text-[#a3a3a3] tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]" />
                  <span>
                    {loading
                      ? "Memuat koleksi buku..."
                      : `${sheetsBooks.length} judul buku & e-book tersedia`}
                  </span>
                </div>
              </motion.div>

              {/* Right Interactive 3D Chess Piece Stage */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, ease: EASE, delay: 0.08 }}
                className="flex flex-col items-center"
              >
                <div className="h-[280px] w-[280px] sm:h-[340px] sm:w-[340px] lg:h-[400px] lg:w-[400px]">
                  <ChessPiece3D
                    piece={heroPiece}
                    speed={0.38}
                    cursorInteraction={true}
                    dragToSpin={true}
                    className="h-full w-full"
                  />
                </div>

                <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-400">
                  {PIECE_LABEL_MAP[heroPiece] || "BISHOP · KURASI PUSTAKA"}
                </span>

                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {HERO_PIECE_OPTIONS.map((opt) => {
                    const active = heroPiece === opt.piece;
                    return (
                      <button
                        key={opt.piece}
                        type="button"
                        onClick={() => {
                          setHeroPiece(opt.piece);
                          handleSelectCategoryTab(opt.category);
                        }}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? "border-[#B19EEF]/50 bg-[#B19EEF]/15 text-[#fafafa]"
                            : "border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </div>

            {/* Parallax Library Notation Ribbon */}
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

          {/* 2. 4 Kategori Buku Interaktif dengan Scroll Parallax & Bidak 3D Mengapung */}
          <section
            id="kategori-buku"
            ref={categorySectionRef}
            aria-labelledby="category-heading"
            className="scroll-mt-20 bg-[#0a0a0a] px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pb-24"
          >
            <div className="mx-auto max-w-[1400px]">
              <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#a3a3a3]">
                    Kategori Kurasi
                  </p>
                  <h2
                    id="category-heading"
                    className="mt-2 font-instrument-serif font-normal text-[clamp(2rem,4vw,3.25rem)] leading-none tracking-[-0.02em] text-[#fafafa]"
                  >
                    Pilih fokus belajarnya
                  </h2>
                </div>
                <p className="max-w-xs text-sm leading-relaxed text-[#a3a3a3]">
                  Klik kartu kategori untuk menyaring katalog buku &amp; e-book
                  secara langsung.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {BOOK_TYPES.map((bookType, idx) => {
                  const count =
                    bookType.filterCategory === "All"
                      ? sheetsBooks.length
                      : countsByCategory[bookType.filterCategory] || 0;
                  const isSelected =
                    selectedBookType?.id === bookType.id ||
                    (bookType.filterCategory === "All" &&
                      selectedCategory === "All" &&
                      !selectedBookType);

                  return (
                    <CategoryBentoCard
                      key={bookType.id}
                      bookType={bookType}
                      count={count}
                      isSelected={isSelected}
                      onSelect={handleSelectBookType}
                      yParallax={idx % 2 === 0 ? catOddY : catEvenY}
                      reduceMotion={Boolean(reduceMotion)}
                    />
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Katalog Buku Editorial */}
          <section
            id="katalog-buku"
            data-books-section
            aria-labelledby="catalog-heading"
            className="scroll-mt-20 border-t border-white/[0.06] bg-[#0a0a0a] px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
          >
            <div className="mx-auto max-w-[1400px]">
              {/* Header + Search + Category Tabs Toolbar */}
              <div className="flex flex-col gap-6 border-b border-white/[0.08] pb-8">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <h2
                      id="catalog-heading"
                      className="font-instrument-serif font-normal text-[clamp(2rem,3.5vw,3rem)] leading-none tracking-[-0.02em] text-[#fafafa]"
                    >
                      Katalog Pustaka
                    </h2>
                    <p className="mt-2 font-mono text-xs text-[#a3a3a3]">
                      Menampilkan {currentBooks.length} dari{" "}
                      {filteredBooks.length} judul
                      {selectedCategory !== "All"
                        ? ` · Kategori ${selectedCategory}`
                        : ""}
                      {searchTerm.trim() ? ` · "${searchTerm.trim()}"` : ""}
                    </p>
                  </div>

                  {/* Minimal Search Input */}
                  <div className="relative w-full lg:max-w-sm">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#a3a3a3]"
                      aria-hidden
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Cari judul, materi, bahasa..."
                      aria-label="Cari buku catur"
                      className="h-11 w-full rounded-full border border-neutral-800 bg-[#141414] pr-10 pl-11 text-sm text-[#fafafa] placeholder:text-[#a3a3a3] transition-colors focus:border-[#B19EEF]/60 focus:outline-none"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        aria-label="Bersihkan pencarian"
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1 text-[#a3a3a3] hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Animated Filter Pills */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div
                    role="radiogroup"
                    aria-label="Filter kategori buku"
                    className="inline-flex flex-wrap items-center rounded-full bg-neutral-900 p-1"
                  >
                    {categoryTabs.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleSelectCategoryTab(cat)}
                          className="relative inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-xs sm:text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          {active && (
                            <motion.span
                              layoutId="book-cat-pill"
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

                  {totalPages > 1 && (
                    <span className="font-mono text-xs text-neutral-500">
                      Halaman {currentPage} dari {totalPages}
                    </span>
                  )}
                </div>
              </div>

              {/* Loading Skeletons */}
              {loading && (
                <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#141414] animate-pulse"
                    >
                      <div className="h-72 bg-white/[0.05]" />
                      <div className="space-y-3 p-5">
                        <div className="h-5 w-3/4 rounded bg-white/10" />
                        <div className="h-12 w-full rounded bg-white/[0.05]" />
                        <div className="h-10 w-full rounded-full bg-white/10" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#141414] p-12 text-center">
                  <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
                  <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                    Gagal Memuat Data Buku
                  </h3>
                  <p className="mt-1.5 text-sm text-[#a3a3a3]">{error}</p>
                  <button
                    type="button"
                    onClick={refetch}
                    className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {/* Editorial Books Grid */}
              {!loading && !error && currentBooks.length > 0 && (
                <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {currentBooks.map((book, idx) => {
                    const numericPrice = parseInt(book.price, 10) || 0;
                    const quantity = getItemQuantity(book.id);
                    const isExpanded = expandedCards.has(book.id);
                    const isHovered = hoveredBookId === book.id;
                    const miniPiece = resolveBookPiece(book.category, idx);

                    return (
                      <motion.article
                        key={book.id}
                        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                          duration: 0.55,
                          ease: EASE,
                          delay: Math.min((idx % 4) * 0.05, 0.2),
                        }}
                        onMouseEnter={() => setHoveredBookId(book.id)}
                        onMouseLeave={() =>
                          setHoveredBookId((prev) =>
                            prev === book.id ? null : prev
                          )
                        }
                        onPointerMove={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          e.currentTarget.style.setProperty(
                            "--mx",
                            `${e.clientX - rect.left}px`
                          );
                          e.currentTarget.style.setProperty(
                            "--my",
                            `${e.clientY - rect.top}px`
                          );
                        }}
                        className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141414]/90 transition-colors duration-300 hover:border-[#B19EEF]/40"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                          style={{
                            background:
                              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), rgba(177, 158, 239, 0.12), transparent 70%)",
                          }}
                        />

                        {/* Top: Cover & Details */}
                        <div className="relative z-10 flex flex-1 flex-col">
                          {/* Cover Frame */}
                          <div className="relative h-72 overflow-hidden border-b border-white/[0.06] bg-[#110d1e]">
                            {book.cover && !imageErrors[book.id] ? (
                              <>
                                <div className="absolute inset-0 bg-white/[0.04] animate-pulse" />
                                <img
                                  src={book.cover}
                                  alt={book.title}
                                  loading="lazy"
                                  className="relative z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  onLoad={(e) => {
                                    if (e.target.previousSibling) {
                                      e.target.previousSibling.style.opacity =
                                        "0";
                                    }
                                  }}
                                  onError={() => {
                                    setImageErrors((prev) => ({
                                      ...prev,
                                      [book.id]: true,
                                    }));
                                  }}
                                />
                              </>
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center text-neutral-500">
                                <BookOpen size={38} aria-hidden />
                                <span className="mt-2 font-mono text-xs uppercase tracking-wider">
                                  Cover Coming Soon
                                </span>
                              </div>
                            )}

                            {/* Subtle bottom gradient for badge legibility */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-[#0a0a0a]/85 to-transparent"
                            />

                            {/* Floating 3D mini piece in top-right */}
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute top-3 right-3 z-20 h-9 w-9 transition-transform duration-300 ${
                                isHovered
                                  ? "scale-110 drop-shadow-[0_0_12px_rgba(177,158,239,0.5)]"
                                  : "drop-shadow-[0_0_8px_rgba(10,10,10,0.85)]"
                              }`}
                            >
                              <ChessPieceMiniIcon
                                piece={miniPiece}
                                hovered={isHovered}
                              />
                            </div>

                            {/* Category & Language badges */}
                            <div className="absolute bottom-3 left-3 z-20 flex flex-wrap gap-1.5">
                              {book.category && (
                                <span className="rounded-full border border-white/15 bg-[#0a0a0a]/80 px-2.5 py-0.5 text-[11px] font-medium text-neutral-200 backdrop-blur-md">
                                  {book.category}
                                </span>
                              )}
                              {book.bahasa && (
                                <span className="rounded-full border border-white/10 bg-[#0a0a0a]/75 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#B19EEF] backdrop-blur-md">
                                  {book.bahasa}
                                </span>
                              )}
                              {bookRatings[String(book.id)] && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-[#0a0a0a]/85 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 backdrop-blur-md">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  {bookRatings[String(book.id)].avg} (
                                  {bookRatings[String(book.id)].count})
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Book Copy */}
                          <div className="flex flex-1 flex-col p-5">
                            <h3 className="font-instrument-serif font-normal text-[1.45rem] leading-[1.15] tracking-[-0.01em] text-[#fafafa] line-clamp-2">
                              {book.title}
                            </h3>

                            <div className="mt-2.5 flex-1">
                              <p
                                className={`text-xs leading-relaxed text-[#a3a3a3] ${
                                  isExpanded ? "" : "line-clamp-3"
                                }`}
                              >
                                {book.deskripsi}
                              </p>
                              {book.deskripsi && book.deskripsi.length > 150 && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(book.id)}
                                  className="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#B19EEF] transition-colors hover:text-white"
                                >
                                  {isExpanded ? (
                                    <>
                                      <ChevronUp className="h-3.5 w-3.5" />
                                      <span>Tutup</span>
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="h-3.5 w-3.5" />
                                      <span>Selengkapnya</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Bottom Price & Actions */}
                        <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/[0.06] px-5 pt-3.5 pb-5">
                          <div>
                            {numericPrice > 0 ? (
                              <span className="text-base font-semibold tracking-tight text-[#fafafa] tabular-nums">
                                {formatPrice(numericPrice)}
                              </span>
                            ) : (
                              <span className="font-mono text-xs text-neutral-500">
                                Coming Soon
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {numericPrice > 0 ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(book)}
                                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#fafafa] px-3.5 text-xs font-medium text-[#0a0a0a] transition-colors hover:bg-neutral-200 active:scale-[0.98]"
                                >
                                  <ShoppingCart size={13} aria-hidden />
                                  <span>
                                    {quantity > 0
                                      ? `Di Keranjang (${quantity})`
                                      : "Beli"}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(book)}
                                  aria-label={`Tambah ${book.title} ke keranjang`}
                                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#fafafa] transition-colors hover:border-[#B19EEF]/50 hover:bg-white/[0.1]"
                                >
                                  <Plus size={14} aria-hidden />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled
                                className="inline-flex h-9 cursor-not-allowed items-center rounded-full border border-white/10 bg-white/[0.04] px-3.5 text-xs font-medium text-neutral-500"
                              >
                                Coming Soon
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}

              {/* Empty Results State */}
              {!loading && !error && currentBooks.length === 0 && (
                <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#141414] p-12 text-center">
                  <BookOpen
                    className="mx-auto mb-3 h-10 w-10 text-neutral-500"
                    aria-hidden
                  />
                  <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                    Tidak ada buku ditemukan
                  </h3>
                  <p className="mt-1.5 text-sm text-[#a3a3a3]">
                    Coba ubah kata kunci pencarian atau pilih kategori lain.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      handleSelectCategoryTab("All");
                    }}
                    className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                  >
                    Reset Pencarian
                  </button>
                </div>
              )}

              {/* Pagination */}
              {!loading && !error && totalPages > 1 && (
                <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141414] p-4 sm:flex-row">
                  <div className="font-mono text-xs text-[#a3a3a3]">
                    Halaman {currentPage} dari {totalPages} &middot; Total{" "}
                    {filteredBooks.length} judul
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goToPrevious}
                      disabled={currentPage === 1}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3.5 text-xs font-medium text-[#fafafa] transition-colors hover:border-[#B19EEF]/40 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                      <span>Prev</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from(
                        { length: Math.min(totalPages, 5) },
                        (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) pageNum = i + 1;
                          else if (currentPage <= 3) pageNum = i + 1;
                          else if (currentPage >= totalPages - 2)
                            pageNum = totalPages - 4 + i;
                          else pageNum = currentPage - 2 + i;

                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => goToPage(pageNum)}
                              className={`h-9 w-9 cursor-pointer rounded-full text-xs font-semibold transition-colors ${
                                currentPage === pageNum
                                  ? "bg-[#fafafa] text-[#0a0a0a]"
                                  : "bg-white/[0.05] text-neutral-300 hover:bg-white/[0.12] hover:text-white"
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={goToNext}
                      disabled={currentPage === totalPages}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3.5 text-xs font-medium text-[#fafafa] transition-colors hover:border-[#B19EEF]/40 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Verified Buyer Book Reviews */}
          <VerifiedReviewsSection
            itemType="book"
            reviews={bookReviews}
            summary={bookReviewSummary}
            loading={reviewsLoading}
            onReviewSaved={refetchBookReviews}
          />

          {/* 4. Cross-Promo Kelas & Konsultasi Rekomendasi Buku */}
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
                  <span>Belajar Lebih Terarah &middot; Dziths Chess</span>
                </div>
                <h2 className="font-instrument-serif font-normal text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.02em] text-[#fafafa]">
                  Ingin dibimbing langsung memahami materinya?
                </h2>
                <p className="mt-3 max-w-lg text-[15px] leading-7 text-[#a3a3a3]">
                  Gabungkan bacaan terbaikmu dengan sesi pelatihan interaktif
                  atau tanyakan rekomendasi buku sesuai level bermainmu.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <a
                  href="/class"
                  onClick={(e) => spaNavigate(e, "/class")}
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#fafafa] pr-4 pl-6 text-[15px] font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                >
                  <span>Lihat Program Kelas</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </a>
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center rounded-full border border-[#262626] px-6 text-[15px] font-medium text-[#fafafa] transition-colors hover:border-[#B19EEF]/40"
                >
                  Tanya Rekomendasi Buku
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

export default Book;
