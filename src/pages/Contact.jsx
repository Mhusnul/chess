import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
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
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  User,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import GsapSmoothWrapper from "../components/common/GsapSmoothWrapper";
import Content from "../components/section/Content.jsx";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import ChessPieceMiniIcon from "../components/reactbits/ChessPieceMiniIcon";
import useToast from "../hooks/useToast.jsx";
import { supabase } from "../utils/supabase";
import { useSiteSettings } from "../hooks/useSiteSettings";

const EASE = [0.22, 1, 0.36, 1];

const RIBBON_TEXT =
  "KONSULTASI KELAS  ·  ♔ @dzithschess  ·  PERTANYAAN E-BOOK  ·  ♗ BANTUAN ORDER  ·  KOLABORASI EVENT  ·  ♕ HUBUNGI KAMI";

const SUBJECT_OPTIONS = [
  { value: "kelas", label: "Pertanyaan Kelas", piece: "king" },
  { value: "buku", label: "Koleksi Buku", piece: "bishop" },
  { value: "pembayaran", label: "Pembayaran", piece: "rook" },
  { value: "kerjasama", label: "Kerjasama", piece: "queen" },
  { value: "lainnya", label: "Lainnya", piece: "pawn" },
];

const PIECE_LABEL_MAP = {
  king: "KING · KONSULTASI KELAS",
  bishop: "BISHOP · KOLEKSI PUSTAKA",
  rook: "ROOK · DUKUNGAN ORDER",
  queen: "QUEEN · KOLABORASI",
  pawn: "PAWN · PERTANYAAN UMUM",
};

const CHECKER_PATTERN_STYLE = {
  backgroundImage:
    "linear-gradient(45deg, #fff 25%, transparent 25%), linear-gradient(-45deg, #fff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #fff 75%), linear-gradient(-45deg, transparent 75%, #fff 75%)",
  backgroundSize: "24px 24px",
  backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
};

function InfoSpotlightCard({
  square,
  num,
  title,
  piece,
  accent = "#B19EEF",
  glow = "rgba(177, 158, 239, 0.16)",
  statusLabel,
  delay = 0,
  icon: Icon,
  onHoverChange,
  reduceMotion,
  children,
}) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);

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
    onHoverChange?.(null);
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: EASE, delay }}
      style={reduceMotion ? undefined : { perspective: 900 }}
      className="h-full"
    >
      <motion.div
        ref={cardRef}
        style={
          reduceMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
        onMouseEnter={() => {
          setHovered(true);
          onHoverChange?.(piece);
        }}
        onMouseLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141414]/90 p-6 sm:p-7 transition-colors duration-300 hover:border-white/20"
      >
        {/* Neon top accent shimmer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] opacity-40 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
          }}
        />

        {/* Subtle checkered chessboard corner texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-40 w-40 opacity-[0.045] transition-opacity duration-300 group-hover:opacity-[0.08] [mask-image:radial-gradient(circle_at_top_right,black_10%,transparent_72%)]"
          style={CHECKER_PATTERN_STYLE}
        />

        {/* Ambient corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full opacity-55 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
          style={{ backgroundColor: glow }}
        />

        {/* Cursor spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(280px circle at var(--mx, 50%) var(--my, 35%), ${glow}, transparent 70%)`,
          }}
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-mono text-[11px] uppercase tracking-[0.18em]"
                  style={{ color: accent }}
                >
                  {num} &middot; {square}
                </span>
                {statusLabel && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    <span>{statusLabel}</span>
                  </span>
                )}
              </div>

              <h2 className="mt-2.5 flex items-center gap-2 font-instrument-serif text-[1.85rem] leading-none text-[#fafafa]">
                <Icon
                  className="h-4 w-4 shrink-0"
                  style={{ color: accent }}
                  aria-hidden
                />
                <span>{title}</span>
              </h2>
            </div>

            <div
              aria-hidden="true"
              className="relative flex h-20 w-20 shrink-0 items-center justify-center sm:h-24 sm:w-24"
            >
              <div
                className="pointer-events-none absolute inset-2 rounded-full opacity-40 blur-xl transition-opacity duration-300 group-hover:opacity-85"
                style={{ backgroundColor: glow }}
              />
              <div
                className={`relative h-full w-full transition-transform duration-300 ${
                  hovered
                    ? "scale-110 drop-shadow-[0_0_16px_rgba(177,158,239,0.5)]"
                    : "drop-shadow-[0_0_8px_rgba(177,158,239,0.22)]"
                }`}
              >
                <ChessPieceMiniIcon piece={piece} hovered={hovered} />
              </div>
            </div>
          </div>

          <div className="mt-4">{children}</div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeFaq, setActiveFaq] = useState(0);
  const [faqData, setFaqData] = useState([]);
  const [loadingFaq, setLoadingFaq] = useState(true);
  const [hoverPiece, setHoverPiece] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const settings = useSiteSettings();
  const { showToast, ToastComponent } = useToast();
  const reduceMotion = useReducedMotion();

  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroAuraY = useTransform(heroScroll, [0, 1], [0, 90]);
  const ribbonX = useTransform(heroScroll, [0, 1], ["-6%", "5%"]);

  useEffect(() => {
    supabase
      .from("faqs")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true })
      .then(({ data }) => {
        setFaqData(data || []);
        setLoadingFaq(false);
      });
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handleCopyEmail = async () => {
    if (!settings.contact_email) return;
    await navigator.clipboard?.writeText(settings.contact_email);
    setCopiedEmail(true);
    showToast("Alamat email disalin ke clipboard!", "success");
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!formData.name || !formData.message) {
        showToast("Harap isi nama dan pesan terlebih dahulu", "error");
        setIsSubmitting(false);
        return;
      }

      const subjectLabel =
        SUBJECT_OPTIONS.find((s) => s.value === formData.subject)?.label ||
        formData.subject ||
        "Umum";

      const waMessage = encodeURIComponent(
        `*PESAN DARI WEBSITE*\n\n` +
          `Nama: ${formData.name}\n` +
          `Email: ${formData.email}\n` +
          `Telepon: ${formData.phone || "-"}\n` +
          `Subjek: ${subjectLabel}\n\n` +
          `Pesan:\n${formData.message}`
      );

      const whatsappNumber = settings.whatsapp_number;
      const isMobile =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        );

      if (isMobile) {
        const mobileUrl = `whatsapp://send?phone=${whatsappNumber}&text=${waMessage}`;
        const webUrl = `https://wa.me/${whatsappNumber}?text=${waMessage}`;

        window.location.href = mobileUrl;
        setTimeout(() => {
          window.open(webUrl, "_blank");
        }, 1000);
      } else {
        window.open(
          `https://wa.me/${whatsappNumber}?text=${waMessage}`,
          "_blank"
        );
      }

      setIsSubmitted(true);
      showToast("Pesan berhasil diarahkan ke WhatsApp!", "success");

      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch {
      showToast("Gagal mengirim pesan. Silakan coba lagi.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeSubjectPiece =
    SUBJECT_OPTIONS.find((s) => s.value === formData.subject)?.piece || "king";
  const heroPiece = hoverPiece || activeSubjectPiece;

  const inputCls =
    "w-full rounded-2xl border border-white/10 bg-[#0a0a0a]/80 py-3 pr-4 pl-11 text-sm text-[#fafafa] placeholder:text-neutral-500 transition-colors focus:border-[#B19EEF]/60 focus:outline-none";

  return (
    <div className="font-jakarta bg-[#0a0a0a] text-[#fafafa] min-h-screen [overflow-x:clip] w-full">
      <ModernNav />
      <ToastComponent />

      <GsapSmoothWrapper>
        <main id="main-content" className="flex-1">
          {/* 1. Editorial Split 3D Contact Hero */}
          <section
            ref={heroRef}
            aria-label="Header Kontak Dziths Chess"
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
                  <span>Kontak &amp; Kolaborasi &middot; Respon Cepat</span>
                </div>

                <h1 className="font-instrument-serif font-normal text-[clamp(3rem,6.5vw,5.25rem)] leading-[0.96] tracking-[-0.025em] text-[#fafafa]">
                  Hubungi kami.
                  <br />
                  <span className="italic text-[#B19EEF]">
                    Mulai percakapan.
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-pretty text-[15px] leading-relaxed text-[#a3a3a3] sm:text-lg">
                  Ada pertanyaan tentang jadwal kelas catur, koleksi e-book,
                  pembayaran, atau kolaborasi turnamen? Tim kami siap membantu
                  kapan saja.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href="#form-kontak"
                    className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-6 text-[15px] font-medium text-[#0a0a0a] transition-colors duration-200 hover:bg-neutral-200"
                  >
                    <span>Kirim Pesan</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </a>
                  <a
                    href={`https://wa.me/${settings.whatsapp_number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-white/[0.07] px-6 text-[15px] font-medium text-[#fafafa] transition-colors duration-200 hover:bg-white/[0.12]"
                  >
                    <Phone className="h-4 w-4 text-[#B19EEF]" aria-hidden />
                    <span>Chat WhatsApp</span>
                  </a>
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
                    piece={heroPiece}
                    speed={0.38}
                    cursorInteraction={true}
                    dragToSpin={true}
                    className="h-full w-full"
                  />
                </div>
                <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-400">
                  {PIECE_LABEL_MAP[heroPiece] || "KING · KONSULTASI KELAS"}
                </span>
              </motion.div>
            </div>

            {/* Parallax Contact Notation Ribbon */}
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

          {/* 2. 3 Kartu Informasi Kontak Interaktif */}
          <section className="bg-[#0a0a0a] px-4 pt-6 pb-12 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-5 md:grid-cols-3">
              <InfoSpotlightCard
                num="01"
                square="e4"
                title="Email"
                piece="bishop"
                accent="#B19EEF"
                glow="rgba(177, 158, 239, 0.16)"
                delay={0}
                icon={Mail}
                onHoverChange={setHoverPiece}
                reduceMotion={Boolean(reduceMotion)}
              >
                <p className="text-sm text-[#a3a3a3] break-all">
                  {settings.contact_email}
                </p>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-[#B19EEF]/40 hover:text-white"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#B19EEF]" />
                      <span>Salin Email</span>
                    </>
                  )}
                </button>
              </InfoSpotlightCard>

              <InfoSpotlightCard
                num="02"
                square="d5"
                title="WhatsApp"
                piece="queen"
                accent="#34d399"
                glow="rgba(52, 211, 153, 0.16)"
                statusLabel="Online"
                delay={0.06}
                icon={Phone}
                onHoverChange={setHoverPiece}
                reduceMotion={Boolean(reduceMotion)}
              >
                <p className="font-mono text-sm text-[#a3a3a3]">
                  +{settings.whatsapp_number}
                </p>
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:border-emerald-400/50 hover:text-white"
                >
                  <span>Buka WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              </InfoSpotlightCard>

              <InfoSpotlightCard
                num="03"
                square="g1"
                title="Jam Operasional"
                piece="rook"
                accent="#818cf8"
                glow="rgba(129, 140, 248, 0.16)"
                delay={0.12}
                icon={Clock}
                onHoverChange={setHoverPiece}
                reduceMotion={Boolean(reduceMotion)}
              >
                <p className="text-sm text-[#a3a3a3]">
                  {settings.business_hours_weekday}
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  {settings.business_hours_weekend}
                </p>
              </InfoSpotlightCard>
            </div>
          </section>

          {/* 3. Form Kirim Pesan & Accordion FAQ */}
          <section
            id="form-kontak"
            className="scroll-mt-20 bg-[#0a0a0a] px-4 py-10 sm:px-6 lg:px-8 lg:py-16"
          >
            <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              {/* Form Card (7 cols) */}
              <div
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
                className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141414]/90 p-6 sm:p-8 lg:col-span-7 transition-colors duration-300 hover:border-white/15"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#B19EEF]/60 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 h-44 w-44 opacity-[0.03] [mask-image:radial-gradient(circle_at_top_right,black_10%,transparent_72%)]"
                  style={CHECKER_PATTERN_STYLE}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      "radial-gradient(360px circle at var(--mx, 50%) var(--my, 35%), rgba(177, 158, 239, 0.09), transparent 70%)",
                  }}
                />
                <div className="relative z-10 mb-6">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B19EEF]">
                    Formulir Pesan
                  </span>
                  <h2 className="mt-2 font-instrument-serif text-[2rem] leading-none text-[#fafafa] sm:text-[2.5rem]">
                    Kirim pesan langsung
                  </h2>
                  <p className="mt-2 text-sm text-[#a3a3a3]">
                    Pilih topik di bawah — pesan akan diteruskan otomatis ke
                    WhatsApp Admin Dziths Chess.
                  </p>
                </div>

                {isSubmitted ? (
                  <div className="relative z-10 py-12 text-center">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/15">
                      <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                    </div>
                    <h3 className="font-instrument-serif text-3xl text-[#fafafa]">
                      Pesan Terkirim!
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[#a3a3a3]">
                      Terima kasih atas pesan Anda. Tim kami akan segera
                      merespons melalui WhatsApp.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsSubmitted(false)}
                      className="mt-6 inline-flex h-11 cursor-pointer items-center rounded-full bg-[#fafafa] px-6 text-sm font-medium text-[#0a0a0a] transition-colors hover:bg-neutral-200"
                    >
                      Kirim Pesan Lain
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="relative z-10 space-y-5">
                    {/* Interactive Subject Chips */}
                    <div>
                      <span className="mb-2 block text-xs font-medium text-neutral-300">
                        Topik Pertanyaan
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {SUBJECT_OPTIONS.map((opt) => {
                          const selected = formData.subject === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  subject: opt.value,
                                }))
                              }
                              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                selected
                                  ? "border-[#B19EEF] bg-[#B19EEF]/15 text-[#fafafa]"
                                  : "border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25 hover:text-white"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                          Nama Lengkap *
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute top-3.5 left-4 h-4 w-4 text-neutral-500" />
                          <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleInputChange}
                            required
                            className={inputCls}
                            placeholder="Nama lengkap Anda"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                          Email *
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute top-3.5 left-4 h-4 w-4 text-neutral-500" />
                          <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            required
                            className={inputCls}
                            placeholder="contoh@email.com"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                        Nomor WhatsApp / Telepon
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute top-3.5 left-4 h-4 w-4 text-neutral-500" />
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className={inputCls}
                          placeholder="+62 812 3456 7890"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                        Pesan *
                      </label>
                      <div className="relative">
                        <MessageSquare className="pointer-events-none absolute top-3.5 left-4 h-4 w-4 text-neutral-500" />
                        <textarea
                          name="message"
                          value={formData.message}
                          onChange={handleInputChange}
                          required
                          rows="4"
                          className={`${inputCls} resize-none`}
                          placeholder="Tulis pesan atau pertanyaan Anda di sini..."
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-6 text-sm font-semibold text-[#0a0a0a] transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
                    >
                      <Send className="h-4 w-4" aria-hidden />
                      <span>
                        {isSubmitting ? "Mengirim..." : "Kirim ke WhatsApp"}
                      </span>
                    </button>
                  </form>
                )}
              </div>

              {/* FAQ Accordion (5 cols) */}
              <div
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
                className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141414]/90 p-6 sm:p-8 lg:col-span-5 transition-colors duration-300 hover:border-white/15"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#B19EEF]/60 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 h-40 w-40 opacity-[0.03] [mask-image:radial-gradient(circle_at_top_right,black_10%,transparent_72%)]"
                  style={CHECKER_PATTERN_STYLE}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      "radial-gradient(300px circle at var(--mx, 50%) var(--my, 35%), rgba(177, 158, 239, 0.09), transparent 70%)",
                  }}
                />
                <div className="relative z-10 mb-6">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B19EEF]">
                    FAQ
                  </span>
                  <h2 className="mt-2 font-instrument-serif text-[2rem] leading-none text-[#fafafa]">
                    Pertanyaan umum
                  </h2>
                </div>

                <div className="relative z-10 space-y-3">
                  {loadingFaq ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-14 rounded-2xl bg-white/[0.05] animate-pulse"
                      />
                    ))
                  ) : faqData.length === 0 ? (
                    <p className="text-sm text-[#a3a3a3]">
                      Belum ada daftar pertanyaan tersedia saat ini.
                    </p>
                  ) : (
                    faqData.map((faq, index) => {
                      const open = activeFaq === index;
                      return (
                        <div
                          key={faq.id ?? index}
                          className={`overflow-hidden rounded-2xl border transition-colors ${
                            open
                              ? "border-[#B19EEF]/40 bg-white/[0.04]"
                              : "border-white/[0.08] bg-[#0a0a0a]/60 hover:border-white/20"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleFaq(index)}
                            aria-expanded={open}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left"
                          >
                            <div className="flex items-baseline gap-3">
                              <span className="font-mono text-xs text-[#B19EEF]">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <span className="text-sm font-medium text-[#fafafa]">
                                {faq.question}
                              </span>
                            </div>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-neutral-400 transition-transform duration-300 ${
                                open ? "rotate-180 text-[#B19EEF]" : ""
                              }`}
                              aria-hidden
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {open && (
                              <motion.div
                                initial={
                                  reduceMotion
                                    ? false
                                    : { height: 0, opacity: 0 }
                                }
                                animate={{ height: "auto", opacity: 1 }}
                                exit={
                                  reduceMotion
                                    ? { opacity: 0 }
                                    : { height: 0, opacity: 0 }
                                }
                                transition={{ duration: 0.28, ease: EASE }}
                                className="overflow-hidden"
                              >
                                <p className="border-t border-white/[0.06] px-4 pt-3 pb-4 text-sm leading-relaxed text-[#a3a3a3]">
                                  {faq.answer}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 4. Lokasi Kami (Jabodetabek) */}
          <section className="bg-[#0a0a0a] px-4 pt-6 pb-20 sm:px-6 lg:px-8">
            <div className="group relative mx-auto max-w-[1400px] overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141414]/90 p-6 sm:p-8 transition-colors duration-300 hover:border-white/15">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#B19EEF]/60 to-transparent opacity-50 transition-opacity duration-300 group-hover:opacity-100"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 h-44 w-44 opacity-[0.03] [mask-image:radial-gradient(circle_at_top_right,black_10%,transparent_72%)]"
                style={CHECKER_PATTERN_STYLE}
              />
              <div className="relative z-10 mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B19EEF]">
                    Area Pelatihan Offline
                  </span>
                  <h2 className="mt-2 font-instrument-serif text-[2rem] leading-none text-[#fafafa] sm:text-[2.5rem]">
                    Lokasi kami
                  </h2>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-300">
                  <MapPin className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
                  <span>{settings.location || "Jabodetabek"}</span>
                </div>
              </div>

              <div className="relative z-10 overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0a]">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1015127.3947614729!2d106.15840715280285!3d-6.349826533092082!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69ec45b619cb31%3A0x1c835056ba51ca21!2sJabodetabek!5e0!3m2!1sid!2sid!4v1758004680898!5m2!1sid!2sid"
                  width="100%"
                  height="380"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Lokasi Kami - Jabodetabek"
                  className="grayscale invert-[0.88] contrast-[0.95] transition-all duration-500 hover:grayscale-0 hover:invert-0 hover:contrast-100"
                />
              </div>
            </div>
          </section>

          <Content />
        </main>
        <Footer />
      </GsapSmoothWrapper>

      <Cart />
    </div>
  );
}

export default Contact;
