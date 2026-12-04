import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Award,
  ChevronDown,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Star,
  Tag,
  X,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import GsapSmoothWrapper from "../components/common/GsapSmoothWrapper";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import Hero26Globe from "../components/reactbits/Hero26Globe";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import ChessPieceMiniIcon from "../components/reactbits/ChessPieceMiniIcon";
import { SPECTRUM_CLASS } from "../components/imageworks/spectrum";
import { softEase, useReducedMotion } from "../components/imageworks/motion";
import { useCourseData } from "../hooks/useCourseDataFixed";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { usePublicReviews } from "../hooks/useReviews";
import VerifiedReviewsSection from "../components/section/VerifiedReviewsSection";
import useCartStore from "../store/cartStore";
import useToast from "../hooks/useToast.jsx";
import coursebg from "../assets/course-bg.jpg";

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

const LEVEL_PATHS = [
  {
    id: "beginner",
    num: "01",
    shortLabel: "Beginner",
    title: "Beginner Class",
    subtitle: "Pondasi pembukaan, pola taktik umum & teknik skakmat dasar",
    dbType: "beginner",
    piece: "pawn",
    square: "e2",
  },
  {
    id: "intermediate",
    num: "02",
    shortLabel: "Intermediate",
    title: "Intermediate Class",
    subtitle: "Rencana middlegame, struktur pion & evaluasi partai rutin",
    dbType: "intermediate",
    piece: "rook",
    square: "a1",
  },
  {
    id: "pro",
    num: "03",
    shortLabel: "Pro Class",
    title: "Pro Class",
    subtitle: "Repertoar turnamen, kalkulasi mendalam & sparing bersama CM",
    dbType: "pro",
    piece: "king",
    square: "e1",
  },
  {
    id: "exclusive",
    num: "04",
    shortLabel: "Exclusive",
    title: "Exclusive Class",
    subtitle: "Bimbingan privat 1-on-1 & tatap muka sesuai target kejuaraan",
    dbType: "offline",
    piece: "queen",
    square: "d1",
  },
];

const TYPE_LABEL_MAP = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  pro: "Pro Class",
  offline: "Exclusive",
};

const PIECE_LABEL_MAP = {
  pawn: "PAWN · PONDASI",
  rook: "ROOK · TAKTIK",
  bishop: "BISHOP · STRATEGI",
  queen: "QUEEN · EXCLUSIVE",
  king: "KING · PRO MASTER",
};

const COURSE_PIECE_ROTATION = ["pawn", "rook", "king", "queen", "bishop"];
const MIN_MEETINGS = 1;
const MAX_MEETINGS = 10;

const formatRp = (value) =>
  Number(value) > 0 ? `Rp ${Number(value).toLocaleString("id-ID")}` : "Gratis";

const PIECE_THEMES = {
  pawn: {
    accent: "#B19EEF",
    glow: "rgba(177, 158, 239, 0.22)",
    spotlight: "rgba(177, 158, 239, 0.14)",
    lightSquare: "rgba(177, 158, 239, 0.16)",
    wash: "linear-gradient(125deg, transparent 20%, rgba(177, 158, 239, 0.12) 68%, rgba(124, 58, 237, 0.22) 100%)",
  },
  rook: {
    accent: "#818cf8",
    glow: "rgba(129, 140, 248, 0.22)",
    spotlight: "rgba(129, 140, 248, 0.14)",
    lightSquare: "rgba(129, 140, 248, 0.17)",
    wash: "linear-gradient(125deg, transparent 20%, rgba(129, 140, 248, 0.12) 68%, rgba(79, 70, 229, 0.22) 100%)",
  },
  king: {
    accent: "#B19EEF",
    glow: "rgba(177, 158, 239, 0.26)",
    spotlight: "rgba(177, 158, 239, 0.16)",
    lightSquare: "rgba(196, 181, 253, 0.18)",
    wash: "linear-gradient(125deg, transparent 20%, rgba(177, 158, 239, 0.15) 66%, rgba(139, 92, 246, 0.25) 100%)",
  },
  queen: {
    accent: "#34d399",
    glow: "rgba(52, 211, 153, 0.22)",
    spotlight: "rgba(52, 211, 153, 0.14)",
    lightSquare: "rgba(52, 211, 153, 0.15)",
    wash: "linear-gradient(125deg, transparent 20%, rgba(52, 211, 153, 0.11) 68%, rgba(16, 185, 129, 0.22) 100%)",
  },
  bishop: {
    accent: "#c084fc",
    glow: "rgba(192, 132, 252, 0.22)",
    spotlight: "rgba(192, 132, 252, 0.14)",
    lightSquare: "rgba(192, 132, 252, 0.16)",
    wash: "linear-gradient(125deg, transparent 20%, rgba(192, 132, 252, 0.12) 68%, rgba(147, 51, 234, 0.22) 100%)",
  },
};

const createChessboardGradientStyle = (lightSquare) => ({
  backgroundImage: `conic-gradient(${lightSquare} 90deg, rgba(10, 10, 14, 0.28) 90deg 180deg, ${lightSquare} 180deg 270deg, rgba(10, 10, 14, 0.28) 270deg)`,
  backgroundSize: "34px 34px",
  maskImage:
    "linear-gradient(115deg, transparent 10%, rgba(0, 0, 0, 0.32) 48%, rgba(0, 0, 0, 0.92) 82%, black 100%)",
  WebkitMaskImage:
    "linear-gradient(115deg, transparent 10%, rgba(0, 0, 0, 0.32) 48%, rgba(0, 0, 0, 0.92) 82%, black 100%)",
});

function resolveCoursePiece(course, index = 0) {
  const haystack = `${course?.title || ""} ${course?.classType || ""} ${
    course?.category || ""
  }`.toLowerCase();

  if (haystack.includes("pawn")) return "pawn";
  if (haystack.includes("rook")) return "rook";
  if (haystack.includes("bishop")) return "bishop";
  if (haystack.includes("queen")) return "queen";
  if (haystack.includes("king")) return "king";

  if (course?.classType === "beginner") return "pawn";
  if (course?.classType === "intermediate") return "rook";
  if (course?.classType === "pro") return "king";
  if (
    course?.classType === "offline" ||
    haystack.includes("exclusive") ||
    haystack.includes("private")
  ) {
    return "queen";
  }

  return COURSE_PIECE_ROTATION[index % COURSE_PIECE_ROTATION.length];
}

/* --- GSAP Directional-Edge Hover Row (ported from agency/services.tsx) --- */
function LevelIndexRow({ level, count, isActive, onSelect }) {
  const itemRef = useRef(null);
  const overlayRef = useRef(null);
  const overlayInnerRef = useRef(null);
  const charsRef = useRef([]);
  const reducedMotion = useReducedMotion();
  const [rowHovered, setRowHovered] = useState(false);

  const animationDefaults = { duration: 0.55, ease: "expo.out" };

  const findClosestEdge = (mouseX, mouseY, width, height) => {
    const topDist = Math.pow(mouseX - width / 2, 2) + Math.pow(mouseY, 2);
    const bottomDist =
      Math.pow(mouseX - width / 2, 2) + Math.pow(mouseY - height, 2);
    return topDist < bottomDist ? "top" : "bottom";
  };

  const handleMouseEnter = (ev) => {
    setRowHovered(true);
    if (
      reducedMotion ||
      !itemRef.current ||
      !overlayRef.current ||
      !overlayInnerRef.current
    )
      return;
    const rect = itemRef.current.getBoundingClientRect();
    const edge = findClosestEdge(
      ev.clientX - rect.left,
      ev.clientY - rect.top,
      rect.width,
      rect.height
    );

    const tl = gsap.timeline({ defaults: animationDefaults });
    tl.set(overlayRef.current, { y: edge === "top" ? "-101%" : "101%" }, 0)
      .set(overlayInnerRef.current, { y: edge === "top" ? "101%" : "-101%" }, 0)
      .to([overlayRef.current, overlayInnerRef.current], { y: "0%" }, 0);

    const validChars = charsRef.current.filter(Boolean);
    if (validChars.length > 0) {
      tl.fromTo(
        validChars,
        { y: 0 },
        {
          y: -26,
          duration: 0.14,
          ease: "sine.out",
          stagger: { each: 0.01, from: "start" },
        },
        0
      ).to(
        validChars,
        {
          y: 0,
          duration: 0.18,
          ease: "sine.inOut",
          stagger: { each: 0.01, from: "start" },
        },
        0.14
      );
    }
  };

  const handleMouseLeave = (ev) => {
    setRowHovered(false);
    if (
      reducedMotion ||
      !itemRef.current ||
      !overlayRef.current ||
      !overlayInnerRef.current
    )
      return;
    const rect = itemRef.current.getBoundingClientRect();
    const edge = findClosestEdge(
      ev.clientX - rect.left,
      ev.clientY - rect.top,
      rect.width,
      rect.height
    );

    gsap.set(charsRef.current.filter(Boolean), { y: 0 });
    gsap
      .timeline({ defaults: animationDefaults })
      .to(overlayRef.current, { y: edge === "top" ? "-101%" : "101%" }, 0)
      .to(overlayInnerRef.current, { y: edge === "top" ? "101%" : "-101%" }, 0);
  };

  const chars = level.title.split("").map((char, i) => (
    <span
      key={i}
      ref={(el) => {
        charsRef.current[i] = el;
      }}
      className="inline-block"
      style={{ whiteSpace: char === " " ? "pre" : undefined }}
    >
      {char}
    </span>
  ));

  return (
    <div
      ref={itemRef}
      className="relative overflow-hidden border-t border-[#262626]"
    >
      <button
        type="button"
        onClick={() => onSelect(level)}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="flex w-full cursor-pointer items-center justify-between gap-6 px-4 py-7 text-left sm:px-8 md:py-9 lg:px-16"
      >
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-6">
          <div
            aria-hidden="true"
            className="hidden h-12 w-12 shrink-0 sm:block sm:h-14 sm:w-14"
          >
            <ChessPieceMiniIcon piece={level.piece} hovered={rowHovered} />
          </div>
          <div className="flex min-w-0 items-baseline gap-3 sm:gap-6">
            <span className="font-mono text-xs text-[#a3a3a3] sm:text-sm">
              {level.num}
            </span>
            <span className="font-instrument-serif font-normal text-[clamp(2rem,4.5vw,4.1rem)] leading-none tracking-[-0.02em] text-[#fafafa]">
              {level.title}
            </span>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#B19EEF]/80 md:inline">
              {level.square}
            </span>
            {isActive && (
              <span className="hidden h-5 items-center rounded-full bg-[#B19EEF] px-2.5 text-[11px] font-semibold text-[#0a0a0a] sm:inline-flex">
                Terpilih
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-6">
          <span className="hidden max-w-xs text-right text-sm text-[#a3a3a3] lg:block">
            {level.subtitle}
          </span>
          <span className="font-mono text-xs text-[#a3a3a3] tabular-nums">
            {count} paket
          </span>
          <ArrowUpRight className="h-5 w-5 text-[#a3a3a3]" aria-hidden />
        </div>
      </button>

      {/* Sliding Inverted Overlay */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#fafafa] text-[#0a0a0a]"
        style={{ transform: "translateY(101%)" }}
      >
        <div
          ref={overlayInnerRef}
          className="flex h-full items-center justify-between gap-6 px-4 sm:px-8 lg:px-16"
          style={{ transform: "translateY(-101%)" }}
        >
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-6">
            <div className="hidden h-12 w-12 shrink-0 sm:block sm:h-14 sm:w-14" />
            <div className="flex min-w-0 items-baseline gap-3 sm:gap-6">
              <span className="font-mono text-xs text-[#0a0a0a]/60 sm:text-sm">
                {level.num}
              </span>
              <span className="font-instrument-serif font-normal text-[clamp(2rem,4.5vw,4.1rem)] leading-none tracking-[-0.02em] text-[#0a0a0a]">
                {chars}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-6">
            <span className="hidden max-w-xs text-right text-sm text-[#0a0a0a]/70 lg:block">
              {level.subtitle}
            </span>
            <span className="font-mono text-xs text-[#0a0a0a]/70 tabular-nums">
              {count} paket
            </span>
            <ArrowUpRight className="h-6 w-6 text-[#0a0a0a]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* --- Scroll-Velocity Kinetic Typography Marquee (agency/projects.tsx) --- */
function useElementWidth(ref) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const updateWidth = () => ref.current && setWidth(ref.current.offsetWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [ref]);
  return width;
}

function VelocityText({ children, baseVelocity = 65, className = "" }) {
  const reducedMotion = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400,
  });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4], {
    clamp: false,
  });
  const copyRef = useRef(null);
  const copyWidth = useElementWidth(copyRef);
  const directionFactor = useRef(1);

  const wrap = (min, max, v) => {
    const range = max - min;
    return ((((v - min) % range) + range) % range) + min;
  };

  const x = useTransform(baseX, (v) =>
    copyWidth === 0 ? "0px" : `${wrap(-copyWidth, 0, v)}px`
  );

  useAnimationFrame((_, delta) => {
    if (reducedMotion || copyWidth === 0) return;
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);
    if (velocityFactor.get() < 0) directionFactor.current = -1;
    else if (velocityFactor.get() > 0) directionFactor.current = 1;
    moveBy += directionFactor.current * moveBy * velocityFactor.get();
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div className="relative w-full overflow-hidden">
      <motion.div className="flex whitespace-nowrap" style={{ x }}>
        {Array.from({ length: 6 }, (_, i) => (
          <span
            className={`shrink-0 ${className}`}
            key={i}
            ref={i === 0 ? copyRef : null}
          >
            {children}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function Class() {
  const id = useId();
  const { courses, loading, error, refetch } = useCourseData();
  const settings = useSiteSettings();
  const {
    reviews: courseReviews,
    loading: reviewsLoading,
    statsByItemId: courseRatings,
    summary: courseReviewSummary,
    refetch: refetchCourseReviews,
  } = usePublicReviews("course");
  const { addToCart } = useCartStore();
  const { showToast, ToastComponent } = useToast();
  const reducedMotion = useReducedMotion();

  const [selectedClassType, setSelectedClassType] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [meetings, setMeetings] = useState(1);
  const [meetingsDraft, setMeetingsDraft] = useState("1");
  const [expandedCards, setExpandedCards] = useState(new Set());
  const [hoveredCourse, setHoveredCourse] = useState(null);
  const ctaRef = useRef(null);

  const { scrollYProgress: ctaProgress } = useScroll({
    target: ctaRef,
    offset: ["start end", "end start"],
  });
  const ctaAuraY = useTransform(ctaProgress, [0, 1], [48, -48]);
  const ctaAuraScale = useTransform(ctaProgress, [0, 0.5, 1], [0.9, 1.08, 0.94]);

  const sidebarPiece = hoveredCourse
    ? resolveCoursePiece(hoveredCourse.course, hoveredCourse.index)
    : selectedClassType?.piece || "king";

  const countsByType = useMemo(() => {
    const map = {};
    for (const c of courses) {
      const k = c.classType || "other";
      map[k] = (map[k] || 0) + 1;
    }
    return map;
  }, [courses]);

  const handleSelectLevel = (level) => {
    setSelectedClassType((prev) => (prev?.id === level.id ? null : level));
    setTimeout(() => {
      document
        .querySelector("#daftar-kelas")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const toggleExpand = (courseId) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      return next;
    });
  };

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      if (selectedClassType && course.classType !== selectedClassType.dbType) {
        return false;
      }
      if (!q) return true;
      return (
        course.title?.toLowerCase().includes(q) ||
        course.category?.toLowerCase().includes(q) ||
        course.materi?.toLowerCase().includes(q) ||
        course.keterangan?.toLowerCase().includes(q)
      );
    });
  }, [courses, selectedClassType, searchQuery]);

  const commitMeetings = (next) => {
    const clamped = Math.min(MAX_MEETINGS, Math.max(MIN_MEETINGS, next));
    setMeetings(clamped);
    setMeetingsDraft(String(clamped));
  };

  const handleAddToCart = (course) => {
    const unitPrice = Number(course.effectivePrice ?? course.price) || 0;
    const baseUnitPrice = Number(course.originalPrice ?? course.price) || 0;
    const cartItem = {
      id: `course-${course.id}`,
      title: course.title,
      price: unitPrice,
      originalPrice: course.hasDiscount ? baseUnitPrice : null,
      promoBadge: course.hasPromo ? course.promoBadge : null,
      bonusSessions: course.bonusSessions || 0,
      promoFirstTimeOnly: Boolean(course.promoFirstTimeOnly),
      img: coursebg,
      author: "Chess Academy",
      category: "Course",
      type: "course",
    };

    for (let i = 0; i < meetings; i++) {
      addToCart(cartItem);
    }
    showToast(
      meetings > 1
        ? `${meetings} pertemuan "${course.title}" ditambahkan ke keranjang!`
        : `"${course.title}" ditambahkan ke keranjang!`,
      "success",
    );
  };

  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] min-h-screen [overflow-x:clip] w-full">
      <ModernNav />
      <ToastComponent />

      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          {/* 1. Hero 26: Interactive 3D Globe Network Hero */}
          <Hero26Globe courseCount={loading ? "..." : courses.length} />

          {/* 2. GSAP Directional-Edge Hover Level Index */}
          <section
            id="jalur-level"
            aria-labelledby="level-index-heading"
            className="scroll-mt-20 bg-[#0a0a0a] pt-16 pb-8"
          >
            <div className="mx-auto mb-10 flex max-w-[1440px] flex-col gap-4 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-8 lg:px-16">
              <div>
                <p className="font-mono text-xs tracking-[0.14em] text-[#a3a3a3] uppercase">
                  Jalur Pelatihan
                </p>
                <h2
                  id="level-index-heading"
                  className="mt-2 font-instrument-serif font-normal text-[clamp(2rem,4vw,3.25rem)] leading-none tracking-[-0.02em] text-[#fafafa]"
                >
                  Empat jalur terukur
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-[#a3a3a3]">
                Klik salah satu jalur di bawah untuk menyaring daftar paket
                kelas secara langsung.
              </p>
            </div>

            <div className="w-full">
              {LEVEL_PATHS.map((lvl) => (
                <LevelIndexRow
                  key={lvl.id}
                  level={lvl}
                  count={countsByType[lvl.dbType] ?? 0}
                  isActive={selectedClassType?.id === lvl.id}
                  onSelect={handleSelectLevel}
                />
              ))}
              <div className="border-t border-[#262626]" />
            </div>
          </section>

          {/* 3. Asymmetric Sticky Sidebar + Wide Ruled Editorial Course Ledger */}
          <section
            id="daftar-kelas"
            data-courses-section
            className="scroll-mt-20 bg-[#0a0a0a] px-4 py-24 sm:px-8 sm:py-32 lg:px-10 xl:px-14"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10 xl:gap-12">
              {/* Left Sticky Filter & Search */}
              <aside className="lg:sticky lg:top-28 lg:self-start">
                <h2 className="font-instrument-serif font-normal text-[2.5rem] leading-none tracking-[-0.02em] text-[#fafafa]">
                  Daftar Paket
                </h2>
                <p className="mt-2 font-mono text-xs text-[#a3a3a3]">
                  Menampilkan {filteredCourses.length} dari {courses.length}{" "}
                  paket
                </p>

                {/* Minimal Search Input */}
                <div className="relative mt-7">
                  <Search className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#a3a3a3]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul atau materi..."
                    aria-label="Cari kelas catur"
                    className="w-full border-b border-[#262626] bg-transparent py-2.5 pr-7 pl-6 text-sm text-[#fafafa] placeholder:text-[#a3a3a3] transition-colors focus:border-[#fafafa] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Bersihkan pencarian"
                      className="absolute top-1/2 right-0 -translate-y-1/2 p-1 text-[#a3a3a3] hover:text-[#fafafa]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Vertical Filter Links */}
                <div className="mt-8 border-t border-[#262626] pt-5">
                  <p className="mb-3 font-mono text-[11px] tracking-wider text-[#a3a3a3] uppercase">
                    Filter Level
                  </p>
                  <ul className="space-y-1">
                    <li>
                      <button
                        type="button"
                        onClick={() => setSelectedClassType(null)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                          !selectedClassType
                            ? "bg-[#171717] font-medium text-[#fafafa]"
                            : "text-[#a3a3a3] hover:text-[#fafafa]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              !selectedClassType ? "bg-[#fafafa]" : "bg-transparent"
                            }`}
                          />
                          Semua Jalur
                        </span>
                        <span className="font-mono text-xs tabular-nums">
                          {courses.length}
                        </span>
                      </button>
                    </li>
                    {LEVEL_PATHS.map((lvl) => {
                      const active = selectedClassType?.id === lvl.id;
                      const cnt = countsByType[lvl.dbType] ?? 0;
                      return (
                        <li key={lvl.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedClassType(lvl)}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                              active
                                ? "bg-[#171717] font-medium text-[#fafafa]"
                                : "text-[#a3a3a3] hover:text-[#fafafa]"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  active ? "bg-[#fafafa]" : "bg-transparent"
                                }`}
                              />
                              {lvl.shortLabel}
                            </span>
                            <span className="font-mono text-xs tabular-nums">
                              {cnt}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Sticky Interactive 3D Piece Showcase */}
                <div
                  aria-hidden="true"
                  className="mt-8 hidden flex-col items-center border-t border-white/[0.06] pt-6 lg:flex"
                >
                  <div className="h-[220px] w-[220px]">
                    <ChessPiece3D
                      piece={sidebarPiece}
                      speed={0.4}
                      cursorInteraction={true}
                      dragToSpin={true}
                      className="h-full w-full"
                    />
                  </div>
                  <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#B19EEF]">
                    {PIECE_LABEL_MAP[sidebarPiece] || "KING · PRO MASTER"}
                  </span>
                </div>
              </aside>

              {/* Right Chessboard-Gradient Course Cards */}
              <div className="min-w-0">
                {/* Top Bar: Filter Jumlah Pertemuan */}
                <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-[#fafafa]">
                      Simulasi Total Biaya Pertemuan
                    </span>
                    <span className="text-xs text-[#a3a3a3]">
                      Harga dan kuota pertemuan di bawah otomatis menyesuaikan jumlah pilihanmu.
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-full border border-white/[0.08] bg-[#0a0a0a] py-1 pl-4 pr-1 sm:justify-end">
                    <label
                      htmlFor={`${id}-meetings`}
                      className="text-xs font-medium text-[#a3a3a3] whitespace-nowrap"
                    >
                      Jumlah pertemuan
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Kurangi pertemuan"
                        disabled={meetings <= MIN_MEETINGS}
                        onClick={() => commitMeetings(meetings - 1)}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#141418] text-[#fafafa] transition-colors hover:border-white/25 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:text-neutral-700"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <input
                        id={`${id}-meetings`}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={meetingsDraft}
                        onChange={(event) => {
                          const digits = event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 2);
                          setMeetingsDraft(digits);
                          if (digits) {
                            setMeetings(
                              Math.min(
                                MAX_MEETINGS,
                                Math.max(MIN_MEETINGS, Number(digits)),
                              ),
                            );
                          }
                        }}
                        onBlur={() =>
                          commitMeetings(Number(meetingsDraft) || MIN_MEETINGS)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "ArrowUp") {
                            event.preventDefault();
                            commitMeetings(meetings + 1);
                          }
                          if (event.key === "ArrowDown") {
                            event.preventDefault();
                            commitMeetings(meetings - 1);
                          }
                        }}
                        className="h-9 w-14 rounded-full border border-white/[0.08] bg-[#141418] text-center text-sm font-medium tabular-nums text-[#fafafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      />
                      <button
                        type="button"
                        aria-label="Tambah pertemuan"
                        disabled={meetings >= MAX_MEETINGS}
                        onClick={() => commitMeetings(meetings + 1)}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#141418] text-[#fafafa] transition-colors hover:border-white/25 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:text-neutral-700"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3.5">
                  {/* Loading Skeleton Cards */}
                  {loading &&
                    Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className="animate-pulse rounded-2xl border border-white/[0.08] bg-[#141418] p-5 sm:px-6 sm:py-5"
                      >
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                          <div className="space-y-2.5">
                            <div className="h-3.5 w-32 rounded bg-white/10" />
                            <div className="h-7 w-60 rounded bg-white/15" />
                            <div className="h-3.5 w-48 rounded bg-white/10" />
                          </div>
                          <div className="h-10 w-36 rounded-full bg-white/10" />
                        </div>
                      </div>
                    ))}

                  {/* Error State */}
                  {error && (
                    <div className="rounded-3xl border border-white/[0.08] bg-[#141418] p-10 text-center sm:p-14">
                      <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
                      <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                        Gagal Memuat Data Kelas
                      </h3>
                      <p className="mt-1.5 text-sm text-[#a3a3a3]">{error}</p>
                      <button
                        type="button"
                        onClick={refetch}
                        className="mt-5 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a]"
                      >
                        Coba Lagi
                      </button>
                    </div>
                  )}

                  {/* Course Cards */}
                  {!loading &&
                    !error &&
                    filteredCourses.map((courseItem, idx) => {
                      const hasPromo = Boolean(courseItem.hasPromo);
                      const isExpanded = expandedCards.has(courseItem.id);
                      const isHovered = hoveredCourse?.course?.id === courseItem.id;
                      const piece = resolveCoursePiece(courseItem, idx);
                      const theme = PIECE_THEMES[piece] || PIECE_THEMES.king;
                      const isHighlight =
                        hasPromo ||
                        courseItem.isRecommended ||
                        courseItem.classType === "pro";
                      const unitPrice =
                        Number(courseItem.effectivePrice ?? courseItem.price) ||
                        0;
                      const baseUnitPrice =
                        Number(courseItem.originalPrice ?? courseItem.price) ||
                        0;
                      const totalPrice = unitPrice * meetings;
                      const originalTotalPrice = baseUnitPrice * meetings;
                      const levelTag =
                        TYPE_LABEL_MAP[courseItem.classType] ||
                        courseItem.classType ||
                        "Course";

                      return (
                        <motion.article
                          key={courseItem.id}
                          initial={
                            reducedMotion ? false : { opacity: 0, y: 18 }
                          }
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{
                            duration: 0.55,
                            ease: softEase,
                            delay: Math.min(idx * 0.04, 0.2),
                          }}
                          onMouseEnter={() =>
                            setHoveredCourse({ course: courseItem, index: idx })
                          }
                          onMouseLeave={() =>
                            setHoveredCourse((prev) =>
                              prev?.course?.id === courseItem.id ? null : prev,
                            )
                          }
                          onPointerMove={(e) => {
                            if (reducedMotion) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            e.currentTarget.style.setProperty(
                              "--mx",
                              `${e.clientX - rect.left}px`,
                            );
                            e.currentTarget.style.setProperty(
                              "--my",
                              `${e.clientY - rect.top}px`,
                            );
                          }}
                          className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br from-[#16161c] via-[#111116] to-[#0c0c10] px-5 py-5 sm:px-6 sm:py-5 transition-all duration-300 hover:-translate-y-0.5 ${
                            isHighlight
                              ? "border-[#B19EEF]/35 shadow-[0_14px_40px_-24px_rgba(177,158,239,0.35)] hover:border-[#B19EEF]/60"
                              : "border-white/[0.08] shadow-[0_12px_32px_-24px_rgba(0,0,0,0.95)] hover:border-white/20"
                          }`}
                        >
                          {/* 1. Diagonal color wash */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                            style={{ background: theme.wash }}
                          />

                          {/* 2. Chessboard gradient texture */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                            style={createChessboardGradientStyle(
                              theme.lightSquare,
                            )}
                          />

                          {/* 3. Top neon shimmer line */}
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] transition-opacity duration-300 ${
                              isHighlight
                                ? "opacity-90"
                                : "opacity-35 group-hover:opacity-95"
                            }`}
                            style={{
                              background: `linear-gradient(90deg, transparent 0%, ${theme.accent} 50%, transparent 100%)`,
                            }}
                          />

                          {/* 4. Ambient aura behind 3D piece */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -left-8 -top-8 h-48 w-48 rounded-full opacity-55 blur-2xl transition-opacity duration-300 group-hover:opacity-90"
                            style={{
                              background: `radial-gradient(circle, ${theme.glow} 0%, transparent 70%)`,
                            }}
                          />

                          {/* 5. Cursor spotlight */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                            style={{
                              background: `radial-gradient(360px circle at var(--mx, 30%) var(--my, 50%), ${theme.spotlight}, transparent 68%)`,
                            }}
                          />

                          <div className="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center md:gap-5 xl:gap-7">
                            {/* Column 1: Floating 3D Piece + Tags, Title & Schedule Info */}
                            <div className="flex min-w-0 items-center gap-4">
                              <div
                                aria-hidden="true"
                                className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16"
                              >
                                <div
                                  className={`pointer-events-none absolute inset-1 rounded-full blur-lg transition-opacity duration-300 ${
                                    isHovered ? "opacity-90" : "opacity-50"
                                  }`}
                                  style={{
                                    background: `radial-gradient(circle, ${theme.glow} 0%, transparent 72%)`,
                                  }}
                                />
                                <div
                                  className={`relative h-full w-full transition-transform duration-300 ${
                                    isHovered
                                      ? "scale-110 -translate-y-0.5 drop-shadow-[0_0_16px_rgba(177,158,239,0.5)]"
                                      : "drop-shadow-[0_0_8px_rgba(177,158,239,0.25)]"
                                  }`}
                                >
                                  <ChessPieceMiniIcon
                                    piece={piece}
                                    hovered={isHovered}
                                  />
                                </div>
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wider text-[#a3a3a3] uppercase">
                                  <span>
                                    {courseItem.category || "Program Kelas"}
                                  </span>
                                  <span className="text-white/20">/</span>
                                  <span className="font-sans tracking-normal normal-case">
                                    {levelTag}
                                  </span>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                  <h3 className="font-instrument-serif font-normal text-[1.7rem] leading-[1.08] tracking-[-0.015em] text-[#fafafa] capitalize sm:text-[2rem]">
                                    {courseItem.title}
                                  </h3>
                                  {courseItem.isRecommended && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#fafafa]">
                                      <span
                                        aria-hidden="true"
                                        className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]"
                                      />
                                      Rekomendasi
                                    </span>
                                  )}
                                  {hasPromo && (
                                    <span
                                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                        courseItem.hasDiscount ||
                                        courseItem.hasBonusSessions
                                          ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                                          : "border border-[#B19EEF]/40 bg-[#B19EEF]/15 text-[#fafafa]"
                                      }`}
                                    >
                                      {courseItem.hasDiscount ||
                                      courseItem.hasBonusSessions ? (
                                        <Tag className="h-3 w-3" />
                                      ) : (
                                        <span
                                          aria-hidden="true"
                                          className={`h-1.5 w-1.5 rounded-full [background-size:200%_100%] motion-safe:animate-[spectrum-drift_14s_linear_infinite] ${SPECTRUM_CLASS}`}
                                        />
                                      )}
                                      {courseItem.promoBadge || "Promo"}
                                    </span>
                                  )}
                                  {courseRatings[String(courseItem.id)] && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                      {courseRatings[String(courseItem.id)].avg} (
                                      {courseRatings[String(courseItem.id)].count})
                                    </span>
                                  )}
                                </div>

                                <p className="mt-1.5 text-sm leading-snug text-[#a3a3a3]">
                                  {courseItem.pertemuan} &bull;{" "}
                                  {courseItem.jamPelatihan}
                                  {courseItem.keterangan
                                    ? ` — ${courseItem.keterangan}`
                                    : ""}
                                </p>

                                {hasPromo &&
                                  (courseItem.promoText ||
                                    courseItem.bonusLabel ||
                                    courseItem.promoEndLabel) && (
                                    <div className="mt-2.5 inline-flex max-w-full items-start gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/[0.08] px-2.5 py-1.5 text-xs leading-snug text-emerald-200/95">
                                      <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                                      <span>
                                        {courseItem.promoText ||
                                          courseItem.bonusLabel}
                                        {courseItem.promoText &&
                                          courseItem.hasBonusSessions &&
                                          !courseItem.promoText
                                            .toLowerCase()
                                            .includes("free") && (
                                            <span className="font-medium text-emerald-100">
                                              {" "}
                                              • {courseItem.bonusLabel}
                                            </span>
                                          )}
                                        {courseItem.promoEndLabel && (
                                          <span className="ml-1.5 font-mono text-[11px] text-emerald-200/75">
                                            ({courseItem.promoEndLabel})
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                  )}
                              </div>
                            </div>

                            {/* Column 2: Compact Price & Pertemuan */}
                            <div className="shrink-0 md:text-right">
                              {courseItem.hasDiscount && (
                                <div className="mb-1 flex items-center gap-2 md:justify-end">
                                  <span className="text-xs text-neutral-500 line-through tabular-nums">
                                    {formatRp(originalTotalPrice)}
                                  </span>
                                  <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                                    -{courseItem.discountPercent}%
                                  </span>
                                </div>
                              )}
                              <p className="font-instrument-serif text-[2rem] leading-none tracking-[-0.02em] whitespace-nowrap text-[#fafafa] tabular-nums sm:text-[2.35rem]">
                                {formatRp(totalPrice)}
                              </p>
                              <p className="mt-1 text-xs text-neutral-400 tabular-nums whitespace-nowrap">
                                {unitPrice > 0
                                  ? meetings === 1
                                    ? "per pertemuan"
                                    : `${meetings} pertemuan`
                                  : courseItem.hasDiscount
                                    ? "Gratis (Promo)"
                                    : "Gratis"}
                              </p>
                            </div>

                            {/* Column 3: Inline Actions */}
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleExpand(courseItem.id)}
                                aria-expanded={isExpanded}
                                className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-black/30 px-3.5 text-sm font-medium text-[#fafafa] backdrop-blur-sm transition-colors hover:border-[#B19EEF]/50 hover:bg-white/[0.08]"
                              >
                                <span>Materi</span>
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform duration-300 ${
                                    isExpanded ? "rotate-180" : ""
                                  }`}
                                  aria-hidden
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleAddToCart(courseItem)}
                                className="group/btn inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[#fafafa] pr-3.5 pl-4 text-sm font-medium text-[#0a0a0a] shadow-[0_0_24px_rgba(177,158,239,0.2)] transition-all hover:bg-neutral-200 hover:shadow-[0_0_28px_rgba(177,158,239,0.34)] active:scale-[0.98]"
                              >
                                <ShoppingCart
                                  className="h-4 w-4"
                                  aria-hidden
                                />
                                <span>Daftar Kelas</span>
                                <ArrowRight
                                  className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5"
                                  aria-hidden
                                />
                              </button>
                            </div>
                          </div>

                          {/* Expandable Syllabus Drawer */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={
                                  reducedMotion
                                    ? false
                                    : { height: 0, opacity: 0 }
                                }
                                animate={{ height: "auto", opacity: 1 }}
                                exit={
                                  reducedMotion
                                    ? { opacity: 0 }
                                    : { height: 0, opacity: 0 }
                                }
                                transition={
                                  reducedMotion
                                    ? { duration: 0.1 }
                                    : { duration: 0.32, ease: softEase }
                                }
                                className="relative z-10 overflow-hidden"
                              >
                                <div className="mt-6 space-y-3 rounded-2xl border border-white/[0.08] bg-[#0a0a0e]/80 p-5 text-sm backdrop-blur-sm">
                                  {courseItem.materi && (
                                    <div>
                                      <p className="font-mono text-[11px] tracking-wider text-[#a3a3a3] uppercase">
                                        Silabus &amp; Materi Pembelajaran
                                      </p>
                                      <p className="mt-1.5 whitespace-pre-line leading-relaxed text-[#fafafa]/85">
                                        {courseItem.materi}
                                      </p>
                                    </div>
                                  )}
                                  {courseItem.isRecommended && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#fafafa]">
                                      <span
                                        aria-hidden="true"
                                        className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]"
                                      />
                                      Rekomendasi
                                    </span>
                                  )}
                                  {hasPromo &&
                                    (courseItem.promoText ||
                                      courseItem.promoEndLabel ||
                                      courseItem.hasDiscount) && (
                                      <p className="flex items-start gap-2 text-emerald-300">
                                        <Award className="mt-0.5 h-4 w-4 shrink-0" />
                                        <span>
                                          {courseItem.promoBadge}
                                          {courseItem.promoText
                                            ? `: ${courseItem.promoText}`
                                            : ""}
                                          {courseItem.promoEndLabel
                                            ? ` (${courseItem.promoEndLabel})`
                                            : ""}
                                        </span>
                                      </p>
                                    )}
                                  {courseItem.syarat && (
                                    <p className="flex items-start gap-2 text-[#a3a3a3]">
                                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                      <span>Syarat: {courseItem.syarat}</span>
                                    </p>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.article>
                      );
                    })}

                  {/* No Results State */}
                  {!loading &&
                    !error &&
                    courses.length > 0 &&
                    filteredCourses.length === 0 && (
                      <div className="rounded-3xl border border-white/[0.08] bg-[#141418] p-10 text-center sm:p-14">
                        <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                          Tidak ada kelas yang cocok
                        </h3>
                        <p className="mt-1.5 text-sm text-[#a3a3a3]">
                          Coba ubah filter level atau bersihkan kata kunci
                          pencarian.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClassType(null);
                            setSearchQuery("");
                          }}
                          className="mt-5 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a]"
                        >
                          Tampilkan Semua Kelas
                        </button>
                      </div>
                    )}

                  {/* Empty DB State */}
                  {!loading && !error && courses.length === 0 && (
                    <div className="rounded-3xl border border-white/[0.08] bg-[#141418] p-10 text-center sm:p-14">
                      <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                        Belum Ada Kelas Tersedia
                      </h3>
                      <p className="mt-1.5 text-sm text-[#a3a3a3]">
                        Silakan hubungi coach secara langsung untuk jadwal
                        terbaru.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Verified Buyer Reviews */}
          <VerifiedReviewsSection
            itemType="course"
            reviews={courseReviews}
            summary={courseReviewSummary}
            loading={reviewsLoading}
            onReviewSaved={refetchCourseReviews}
          />

          {/* 4. Kinetic Velocity Marquee + Minimal Consultation Strip */}
          <section className="overflow-hidden border-t border-[#262626] bg-[#0a0a0a] py-14">
            <VelocityText
              baseVelocity={55}
              className="px-6 font-instrument-serif text-[clamp(3.25rem,9vw,8.5rem)] leading-none tracking-[-0.02em] text-white/15 uppercase select-none"
            >
              Opening &bull;{" "}
              <span className="italic text-[#B19EEF]/35">Middlegame</span> &bull;
              Endgame &bull;{" "}
              <span className="italic text-[#B19EEF]/35">Sparing Coach</span>{" "}
              &bull;&nbsp;
            </VelocityText>
          </section>

          <section
            ref={ctaRef}
            className="relative overflow-hidden border-t border-[#262626] bg-[#0a0a0a] px-4 py-20 sm:px-8 lg:px-16"
          >
            <motion.div
              aria-hidden="true"
              style={
                reducedMotion ? undefined : { y: ctaAuraY, scale: ctaAuraScale }
              }
              className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(177,158,239,0.12)_0%,rgba(82,39,255,0.06)_42%,transparent_72%)] blur-2xl"
            />
            <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div>
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0a0a0a]/80 px-3.5 py-1 text-xs font-medium text-neutral-300 backdrop-blur-md">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]"
                    aria-hidden
                  />
                  <span>Konsultasi Gratis &middot; Coach CM Dziths</span>
                </div>
                <h2 className="font-instrument-serif font-normal text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.02em] text-[#fafafa]">
                  Masih ragu memilih jalur kelas?
                </h2>
                <p className="mt-3 max-w-lg text-[15px] leading-7 text-[#a3a3a3]">
                  Konsultasikan rating dan target turnamenmu langsung bersama
                  tim Dziths Chess sebelum mendaftar.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#fafafa] pr-4 pl-6 text-[15px] font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
                >
                  Konsultasi WhatsApp
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </a>
                <a
                  href="/book"
                  onClick={(e) => spaNavigate(e, "/book")}
                  className="inline-flex h-12 items-center rounded-full border border-[#262626] px-6 text-[15px] font-medium text-[#fafafa] transition-colors hover:border-white/30"
                >
                  Lihat Koleksi E-Book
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

export default Class;
