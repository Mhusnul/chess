import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Minus, Plus, Tag } from "lucide-react";
import { useCourseData } from "../../hooks/useCourseDataFixed";
import useCartStore from "../../store/cartStore";
import useToast from "../../hooks/useToast.jsx";
import ChessPiece3D from "../reactbits/ChessPiece3D";
import ChessPieceMiniIcon from "../reactbits/ChessPieceMiniIcon";
import coursebg from "../../assets/course-bg.jpg";

const EASE = [0.22, 1, 0.36, 1];
const MIN_SEATS = 1;
const MAX_SEATS = 10;

const LEVEL_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  pro: "Pro",
  offline: "Exclusive",
};

const LEVEL_ORDER = ["beginner", "intermediate", "pro", "offline"];

const COURSE_PIECE_ROTATION = ["pawn", "rook", "king", "queen", "bishop"];

const createChessboardGradientStyle = (lightSquare) => ({
  backgroundImage: `conic-gradient(${lightSquare} 90deg, rgba(10, 10, 14, 0.28) 90deg 180deg, ${lightSquare} 180deg 270deg, rgba(10, 10, 14, 0.28) 270deg)`,
  backgroundSize: "34px 34px",
  maskImage:
    "linear-gradient(115deg, transparent 10%, rgba(0, 0, 0, 0.32) 48%, rgba(0, 0, 0, 0.92) 82%, black 100%)",
  WebkitMaskImage:
    "linear-gradient(115deg, transparent 10%, rgba(0, 0, 0, 0.32) 48%, rgba(0, 0, 0, 0.92) 82%, black 100%)",
});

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

function resolveCoursePiece(course, index) {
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

const FALLBACK_COURSES = [
  {
    id: "fallback-beginner",
    title: "Beginner Class",
    price: 250000,
    category: "Dasar & Pembukaan",
    classType: "beginner",
    materi:
      "Aturan & notasi catur;Pola taktik & skakmat dasar;Prinsip pembukaan yang solid",
    pertemuan: "4x Pertemuan",
    jamPelatihan: "60 Menit / Sesi",
    keterangan:
      "Pondasi lengkap untuk pemain pemula yang ingin memahami alur permainan secara terarah.",
  },
  {
    id: "fallback-pro",
    title: "Pro Class",
    price: 550000,
    category: "Kompetitif & Turnamen",
    classType: "pro",
    materi:
      "Repertoar opening turnamen;Kalkulasi mendalam & strategi middlegame;Bedah partai bersama CM",
    pertemuan: "8x Pertemuan",
    jamPelatihan: "90 Menit / Sesi",
    keterangan:
      "Program intensif persiapan kejuaraan bersama Coach CM Dziththauly Ramadhan.",
  },
  {
    id: "fallback-offline",
    title: "Exclusive Private Class",
    price: 900000,
    category: "Privat 1-on-1",
    classType: "offline",
    materi:
      "Kurikulum personal sesuai target rating;Simulasi partai klasik & analisis langsung;Laporan progres berkala",
    pertemuan: "Jadwal Fleksibel",
    jamPelatihan: "90–120 Menit / Sesi",
    keterangan:
      "Pendampingan privat tatap muka atau online dengan fokus evaluasi spesifik tiap murid.",
  },
];

const primary =
  "group/btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#fafafa] px-5 text-sm font-medium text-[#0a0a0a] shadow-[0_0_24px_rgba(177,158,239,0.22)] transition-all duration-200 hover:bg-neutral-200 hover:shadow-[0_0_30px_rgba(177,158,239,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] cursor-pointer active:scale-[0.98]";

const secondary =
  "group/btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-5 text-sm font-medium text-[#fafafa] transition-all duration-200 hover:border-[#fafafa] hover:bg-[#fafafa] hover:text-[#0a0a0a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] cursor-pointer active:scale-[0.98]";

const stepButton =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-neutral-800 bg-[#0a0a0a] text-[#fafafa] transition-colors duration-200 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a] cursor-pointer disabled:cursor-not-allowed disabled:text-neutral-700 disabled:hover:bg-[#0a0a0a]";

const formatRp = (value) =>
  Number(value) > 0 ? `Rp ${Number(value).toLocaleString("id-ID")}` : "Gratis";

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

function parseMateriList(course) {
  const raw = (course.materi || "").trim();
  let items = raw
    ? raw
        .split(/[\n;•]+/)
        .map((s) => s.replace(/^[\s\-–•\d.)]+/, "").trim())
        .filter(Boolean)
    : [];

  if (items.length === 1 && items[0].includes(",")) {
    items = items[0]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  if (items.length === 0) {
    items = [
      course.pertemuan || "Materi terstruktur sesuai level",
      course.jamPelatihan || "Sesi interaktif & studi kasus",
      "Evaluasi partai bersama Coach CM Dziths",
    ];
  }

  return items.slice(0, 3);
}

function Figure({ value }) {
  const reduce = useReducedMotion();
  const chars = value.split("");
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex tabular-nums">
        {chars.map((char, index) => (
          <span
            key={chars.length - index}
            className="relative inline-flex overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={char}
                initial={{ opacity: 0, y: reduce ? 0 : "0.45em" }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : "-0.45em" }}
                transition={{ duration: 0.35, ease: EASE }}
                className="inline-block whitespace-pre"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </>
  );
}

export function Course() {
  const id = useId();
  const reduce = useReducedMotion();
  const { courses, loading } = useCourseData();
  const { addToCart } = useCartStore();
  const { showToast, ToastComponent } = useToast();

  const [selectedLevel, setSelectedLevel] = useState("all");
  const [seats, setSeats] = useState(1);
  const [draft, setDraft] = useState("1");
  const [hoveredId, setHoveredId] = useState(null);

  const sourceCourses = useMemo(
    () => (courses.length > 0 ? courses : FALLBACK_COURSES),
    [courses],
  );

  const levelOptions = useMemo(() => {
    const present = new Set(
      sourceCourses.map((c) => c.classType).filter(Boolean),
    );
    const dynamic = LEVEL_ORDER.filter((lvl) => present.has(lvl)).map(
      (lvl) => ({
        value: lvl,
        label: LEVEL_LABELS[lvl] || lvl,
      }),
    );
    return [{ value: "all", label: "Semua" }, ...dynamic];
  }, [sourceCourses]);

  const displayedCourses = useMemo(() => {
    if (selectedLevel !== "all") {
      return sourceCourses.filter((c) => c.classType === selectedLevel);
    }
    const homeFeatured = sourceCourses.filter((c) => c.showOnHome);
    if (homeFeatured.length > 0) return homeFeatured;
    if (sourceCourses.length <= 4) return sourceCourses;

    const picked = [];
    const seenIds = new Set();
    for (const lvl of LEVEL_ORDER) {
      const match = sourceCourses.find((c) => c.classType === lvl);
      if (match && !seenIds.has(match.id)) {
        picked.push(match);
        seenIds.add(match.id);
      }
    }
    for (const c of sourceCourses) {
      if (picked.length >= 4) break;
      if (!seenIds.has(c.id)) {
        picked.push(c);
        seenIds.add(c.id);
      }
    }
    return picked;
  }, [sourceCourses, selectedLevel]);

  const hasExplicitRecommended = useMemo(
    () => displayedCourses.some((c) => c.isRecommended),
    [displayedCourses],
  );

  const recommendedId = useMemo(() => {
    const pro = displayedCourses.find((c) => c.classType === "pro");
    if (pro) return pro.id;
    const mid =
      displayedCourses[Math.floor(displayedCourses.length / 2)] ||
      displayedCourses[0];
    return mid?.id;
  }, [displayedCourses]);

  const activeHeroPiece = useMemo(() => {
    if (hoveredId) {
      const hoveredIndex = displayedCourses.findIndex(
        (c) => c.id === hoveredId,
      );
      if (hoveredIndex !== -1) {
        return resolveCoursePiece(displayedCourses[hoveredIndex], hoveredIndex);
      }
    }
    if (selectedLevel !== "all" && displayedCourses.length > 0) {
      return resolveCoursePiece(displayedCourses[0], 0);
    }
    return "king";
  }, [hoveredId, selectedLevel, displayedCourses]);

  const commitSeats = (next) => {
    const clamped = Math.min(MAX_SEATS, Math.max(MIN_SEATS, next));
    setSeats(clamped);
    setDraft(String(clamped));
  };

  const handleEnroll = (course) => {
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

    for (let i = 0; i < seats; i++) {
      addToCart(cartItem);
    }
    showToast(
      seats > 1
        ? `${seats} pertemuan "${course.title}" ditambahkan ke keranjang!`
        : `"${course.title}" ditambahkan ke keranjang!`,
      "success",
    );
  };

  return (
    <section
      id="course"
      aria-labelledby={`${id}-heading`}
      className="relative flex w-full items-center overflow-hidden bg-[#0a0a0a] px-4 py-20 text-[#fafafa] sm:px-6 sm:py-24 lg:px-8 lg:py-28"
    >
      <ToastComponent />

      <div className="mx-auto w-full max-w-[1400px]">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: EASE }}
            className="max-w-3xl"
          >
            <h2
              id={`${id}-heading`}
              className="font-instrument-serif font-normal text-4xl leading-[1.06] tracking-[-0.025em] text-[#fafafa] text-balance sm:text-5xl lg:text-6xl"
            >
              Pilih kelas &amp; lihat estimasi biaya sebelum mendaftar.
            </h2>
            <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-[#a3a3a3] sm:text-lg">
              Atur level kelas dan jumlah pertemuan untuk melihat total biaya
              secara transparan. Semua program dibimbing langsung oleh Coach CM
              Dziththauly Ramadhan.
            </p>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.08 }}
            aria-hidden="true"
            className="mx-auto h-[300px] w-[300px] shrink-0 sm:h-[360px] sm:w-[360px] lg:mx-0 lg:-my-10 lg:h-[420px] lg:w-[420px] xl:h-[460px] xl:w-[460px]"
          >
            <ChessPiece3D
              piece={activeHeroPiece}
              speed={0.38}
              cursorInteraction={true}
              dragToSpin={true}
              className="h-full w-full"
            />
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.06 }}
          className="mt-12 flex flex-col gap-6 sm:mt-16 lg:flex-row lg:items-center lg:justify-between"
        >
          <div
            role="radiogroup"
            aria-label="Filter level kelas"
            className="inline-flex flex-wrap items-center rounded-full bg-neutral-900 p-1 w-full sm:w-auto"
          >
            {levelOptions.map((option) => {
              const selected = selectedLevel === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedLevel(option.value)}
                  className="relative inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-none"
                >
                  {selected && (
                    <motion.span
                      layoutId={`${id}-level`}
                      transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
                      className="absolute inset-0 rounded-full border border-neutral-700 bg-neutral-800"
                    />
                  )}
                  <span
                    className={`relative whitespace-nowrap transition-colors duration-200 ${
                      selected
                        ? "text-[#fafafa]"
                        : "text-neutral-400 hover:text-neutral-200"
                    }`}
                  >
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-full border border-white/[0.08] bg-[#141418] py-1.5 pl-4 pr-1.5 lg:justify-end">
            <label
              htmlFor={`${id}-seats`}
              className="text-sm font-medium text-[#a3a3a3]"
            >
              Jumlah pertemuan
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi pertemuan"
                disabled={seats <= MIN_SEATS}
                onClick={() => commitSeats(seats - 1)}
                className={stepButton}
              >
                <Minus className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <input
                id={`${id}-seats`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={draft}
                onChange={(event) => {
                  const digits = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 2);
                  setDraft(digits);
                  if (digits) {
                    setSeats(
                      Math.min(MAX_SEATS, Math.max(MIN_SEATS, Number(digits))),
                    );
                  }
                }}
                onBlur={() => commitSeats(Number(draft) || MIN_SEATS)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    commitSeats(seats + 1);
                  }
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    commitSeats(seats - 1);
                  }
                }}
                className="h-11 w-16 rounded-full border border-neutral-800 bg-[#0a0a0a] text-center text-sm font-medium tabular-nums text-[#fafafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
              />
              <button
                type="button"
                aria-label="Tambah pertemuan"
                disabled={seats >= MAX_SEATS}
                onClick={() => commitSeats(seats + 1)}
                className={stepButton}
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </motion.div>

        {loading && courses.length === 0 ? (
          <div className="mt-8 flex flex-col gap-4">
            {[0, 1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="h-40 rounded-3xl border border-white/[0.08] bg-[#141418] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <ul className="mt-8 flex flex-col gap-4">
            {displayedCourses.map((course, index) => {
              const isRecommended = hasExplicitRecommended
                ? Boolean(course.isRecommended)
                : course.id === recommendedId;
              const isHovered = hoveredId === course.id;
              const piece = resolveCoursePiece(course, index);
              const theme = PIECE_THEMES[piece] || PIECE_THEMES.king;
              const unitPrice = Number(course.effectivePrice ?? course.price) || 0;
              const baseUnitPrice =
                Number(course.originalPrice ?? course.price) || 0;
              const total = unitPrice * seats;
              const originalTotal = baseUnitPrice * seats;
              const includes = parseMateriList(course);
              const metaParts = [
                LEVEL_LABELS[course.classType] || course.category,
                course.pertemuan,
                course.jamPelatihan,
              ].filter(Boolean);

              return (
                <motion.li
                  key={course.id}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{
                    duration: 0.6,
                    ease: EASE,
                    delay: 0.08 + index * 0.06,
                  }}
                  onMouseEnter={() => setHoveredId(course.id)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === course.id ? null : prev))
                  }
                  onPointerMove={(e) => {
                    if (reduce) return;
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
                  className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br from-[#16161c] via-[#121216] to-[#0d0d10] p-6 sm:p-8 transition-all duration-300 hover:-translate-y-0.5 ${
                    isRecommended
                      ? "border-[#B19EEF]/35 shadow-[0_18px_50px_-24px_rgba(177,158,239,0.35)] hover:border-[#B19EEF]/60"
                      : "border-white/[0.08] shadow-[0_14px_38px_-26px_rgba(0,0,0,0.95)] hover:border-white/20"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: theme.wash }}
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                    style={createChessboardGradientStyle(theme.lightSquare)}
                  />

                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] transition-opacity duration-300 ${
                      isRecommended
                        ? "opacity-90"
                        : "opacity-35 group-hover:opacity-95"
                    }`}
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${theme.accent} 50%, transparent 100%)`,
                    }}
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-8 -top-8 h-48 w-48 rounded-full blur-2xl transition-opacity duration-300 opacity-55 group-hover:opacity-90"
                    style={{
                      background: `radial-gradient(circle, ${theme.glow} 0%, transparent 70%)`,
                    }}
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background: `radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), ${theme.spotlight}, transparent 68%)`,
                    }}
                  />

                  <div className="relative z-10 grid gap-6 md:grid-cols-2 md:gap-x-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.95fr)_minmax(185px,0.75fr)] lg:items-center">
                    <div className="flex items-center gap-4 sm:gap-5">
                      <div
                        aria-hidden="true"
                        className="relative h-16 w-16 shrink-0 sm:h-[80px] sm:w-[80px]"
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
                          <ChessPieceMiniIcon piece={piece} hovered={isHovered} />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-instrument-serif font-normal text-2xl sm:text-[28px] leading-tight tracking-tight text-[#fafafa]">
                            {course.title}
                          </h3>
                          {isRecommended && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#fafafa]">
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] animate-pulse"
                              />
                              Rekomendasi
                            </span>
                          )}
                          {course.hasPromo && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                              <Tag className="h-3 w-3" />
                              {course.promoBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#a3a3a3]">
                          {course.keterangan ||
                            "Kurikulum terarah bersama Coach CM Dziththauly Ramadhan."}
                        </p>
                        {course.hasPromo &&
                          (course.promoText ||
                            course.bonusLabel ||
                            course.promoEndLabel) && (
                            <div className="mt-2.5 inline-flex max-w-full items-start gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/[0.08] px-2.5 py-1.5 text-xs leading-snug text-emerald-200/95">
                              <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                              <span>
                                {course.promoText || course.bonusLabel}
                                {course.promoText &&
                                  course.hasBonusSessions &&
                                  !course.promoText
                                    .toLowerCase()
                                    .includes("free") && (
                                    <span className="font-medium text-emerald-100">
                                      {" "}
                                      • {course.bonusLabel}
                                    </span>
                                  )}
                                {course.promoEndLabel && (
                                  <span className="ml-1.5 font-mono text-[11px] text-emerald-200/75">
                                    ({course.promoEndLabel})
                                  </span>
                                )}
                              </span>
                            </div>
                          )}
                        {metaParts.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {metaParts.map((part) => (
                              <span
                                key={part}
                                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] font-mono text-neutral-300"
                              >
                                {part}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2.5 text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                        Materi utama
                      </p>
                      <ul className="space-y-2.5">
                        {includes.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-neutral-300"
                          >
                            <span className="mt-[0.2em] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#B19EEF]/15 text-[#B19EEF]">
                              <Check className="h-2.5 w-2.5" strokeWidth={2.25} />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="mb-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500">
                        Estimasi total
                      </p>
                      {course.hasDiscount && (
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-xs text-neutral-500 line-through tabular-nums">
                            {formatRp(originalTotal)}
                          </span>
                          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                            -{course.discountPercent}%
                          </span>
                        </div>
                      )}
                      <p className="flex items-baseline gap-1.5 text-[#fafafa]">
                        <span className="text-3xl font-medium tracking-tight sm:text-4xl">
                          <Figure value={formatRp(total)} />
                        </span>
                      </p>
                      <p className="mt-2 text-sm text-neutral-400 tabular-nums">
                        {unitPrice > 0 ? (
                          <>
                            <Figure value={formatRp(unitPrice)} /> / pertemuan ·{" "}
                            {seats} pertemuan
                          </>
                        ) : course.hasDiscount ? (
                          "Gratis selama masa promo"
                        ) : (
                          "Program kelas terbuka gratis"
                        )}
                      </p>
                    </div>

                    <div className="md:flex md:items-end md:justify-end lg:block">
                      <button
                        type="button"
                        onClick={() => handleEnroll(course)}
                        className={`${isRecommended ? primary : secondary} md:w-auto lg:w-full`}
                      >
                        <span>Daftar Kelas</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-500">
            Harga sudah final dalam Rupiah. Jadwal sesi dikoordinasikan setelah
            pendaftaran.
          </p>
          <a
            href="/class"
            onClick={(e) => spaNavigate(e, "/class")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#fafafa] transition-colors hover:text-[#B19EEF] w-fit"
          >
            <span>Lihat semua {sourceCourses.length} kelas di halaman Kelas</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}

export default Course;
