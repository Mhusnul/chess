import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import logo from "../../assets/logo1.png";
import { supabase } from "../../utils/supabase";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { softEase, useReducedMotion } from "../imageworks/motion";
import { SPECTRUM_CLASS } from "../imageworks/spectrum";

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

function Newsletter() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || submitting || done) return;

    setSubmitting(true);
    setErrMsg("");

    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: cleanEmail });

    setSubmitting(false);

    if (error) {
      if (error.code === "23505") {
        setDone(true);
        setFeedback("Email kamu sudah terdaftar di daftar update kami.");
        return;
      }
      setErrMsg("Gagal menyimpan email. Pastikan format email valid.");
      return;
    }

    setDone(true);
    setFeedback("Terima kasih! Kamu sudah masuk daftar update kami.");
  };

  return (
    <div className="max-w-[26rem]">
      <h2 className="font-instrument-serif font-normal text-[2rem] leading-none tracking-[-0.01em] text-[#fafafa]">
        Jangan lewatkan update
      </h2>
      <p className="mt-2 text-[15px] text-[#a3a3a3]">
        Artikel strategi catur, jadwal kelas baru, dan rilis e-book terbaru dari
        Dziths Chess.
      </p>
      <form
        onSubmit={onSubmit}
        className="relative mt-6"
        aria-label="Berlangganan update"
      >
        <label htmlFor="footer-email" className="sr-only">
          Alamat email
        </label>
        <input
          id="footer-email"
          type="email"
          name="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errMsg) setErrMsg("");
          }}
          disabled={done || submitting}
          placeholder="Masukkan email kamu"
          autoComplete="email"
          className="h-13 w-full rounded-xl border border-[#262626] bg-[#0a0a0a] pr-14 pl-4 text-[15px] text-[#fafafa] placeholder:text-[#a3a3a3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-80"
        />
        <button
          type="submit"
          aria-label={done ? "Terdaftar" : submitting ? "Menyimpan..." : "Daftar"}
          disabled={done || submitting}
          className="absolute top-1.5 right-1.5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-[#fafafa] text-[#0a0a0a] transition-[opacity,transform] hover:opacity-85 active:scale-95 disabled:cursor-default disabled:bg-emerald-600 disabled:text-white"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : done ? (
            <Check className="h-4 w-4" aria-hidden />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden />
          )}
        </button>
      </form>
      <p
        role="status"
        aria-live="polite"
        className={`mt-2 text-sm transition-opacity ${
          errMsg
            ? "text-red-400 opacity-100"
            : done
              ? "text-[#a3a3a3] opacity-100"
              : "opacity-0"
        }`}
      >
        {errMsg || feedback || "\u00a0"}
      </p>
    </div>
  );
}

const PROBE_PX = 100;
const FILL = 0.98;
const GLOW_R = 0.9;

function GiantBrand({ className }) {
  const colRef = useRef(null);
  const rowRef = useRef(null);
  const reducedMotion = useReducedMotion();

  const rawX = useMotionValue(-9999);
  const rawY = useMotionValue(-9999);
  const rawOn = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 300, damping: 30, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 300, damping: 30, mass: 0.5 });
  const on = useSpring(rawOn, { stiffness: 120, damping: 22 });
  const radius = useMotionValue(120);
  const mask = useMotionTemplate`radial-gradient(${radius}px at ${x}px ${y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 28%, rgba(0,0,0,0.55) 58%, transparent 100%)`;

  useEffect(() => {
    const col = colRef.current;
    const row = rowRef.current;
    if (!col || !row) return;

    const measure = () => {
      const prevCol = col.style.fontSize;
      col.style.fontSize = `${PROBE_PX}px`;
      const ratio = row.getBoundingClientRect().width / PROBE_PX;
      col.style.fontSize = prevCol;
      return ratio;
    };

    let ratio = 0;
    const fit = () => {
      if (col.clientWidth < 1) return;
      if (!ratio) ratio = measure();
      if (!ratio) return;
      const size = (col.clientWidth * FILL) / ratio;
      col.style.fontSize = `${size}px`;
      col.style.height = `${size * 0.72}px`;
      radius.set(size * 0.72 * GLOW_R);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(col);

    document.fonts?.ready.then(() => {
      ratio = 0;
      fit();
    });
    return () => ro.disconnect();
  }, [radius]);

  const onMove = (e) => {
    if (reducedMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set(e.clientX - r.left);
    rawY.set(e.clientY - r.top);
    rawOn.set(1);
  };

  const onEnter = (e) => {
    if (reducedMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.jump(e.clientX - r.left);
    y.jump(e.clientY - r.top);
  };

  const rowClass =
    "absolute bottom-[-0.24em] left-1/2 flex -translate-x-1/2 items-end gap-[0.14em] leading-none font-medium tracking-[-0.04em] whitespace-nowrap select-none";

  return (
    <div
      ref={colRef}
      aria-hidden="true"
      onPointerMove={onMove}
      onPointerEnter={onEnter}
      onPointerLeave={() => rawOn.set(0)}
      className="relative h-[15vw] overflow-hidden"
    >
      <div ref={rowRef} className={`${rowClass} ${className ?? ""}`}>
        <span>Dziths Chess</span>
      </div>
      {!reducedMotion && (
        <motion.div
          style={{
            opacity: on,
            maskImage: mask,
            WebkitMaskImage: mask,
          }}
          className="absolute inset-0"
        >
          <div
            className={`${SPECTRUM_CLASS} ${rowClass} [background-size:200%_100%] bg-clip-text text-transparent motion-safe:animate-[spectrum-drift_14s_linear_infinite]`}
          >
            <span>Dziths Chess</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Footer() {
  const settings = useSiteSettings();
  const ref = useRef(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });
  const rise = useTransform(scrollYProgress, [0, 1], ["52%", "0%"]);
  const fade = useTransform(scrollYProgress, [0, 0.6], [0.3, 1]);

  const columns = [
    {
      title: "Akademi",
      links: [
        { label: "Home", href: "/", internal: true },
        { label: "Kelas Catur", href: "/class", internal: true },
        { label: "E-Book", href: "/book", internal: true },
        { label: "Checkout", href: "/checkout", internal: true },
      ],
    },
    {
      title: "Komunitas",
      links: [
        { label: "Blog & Artikel", href: "/blog", internal: true },
        { label: "Komunitas", href: "/community", internal: true },
        { label: "Hubungi Coach", href: "/contact", internal: true },
        { label: "Donasi Saweria", href: settings.saweria_url },
      ],
    },
    {
      title: "Platform",
      links: [
        { label: "YouTube", href: settings.youtube_url },
        { label: "Instagram", href: settings.instagram_url },
        { label: "Twitch", href: settings.twitch_url },
        { label: "TikTok", href: settings.tiktok_url },
      ],
    },
  ];

  return (
    <footer
      id="footer"
      ref={ref}
      aria-labelledby="footer-heading"
      className="relative overflow-hidden bg-[#0a0a0a] text-[#fafafa] font-jakarta"
    >
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <motion.div style={reducedMotion ? {} : { y: rise, opacity: fade }}>
          <GiantBrand className="text-white/[0.12]" />
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.9, ease: softEase }}
          className="relative -mt-px mb-4 rounded-2xl border border-[#262626] bg-[#171717] px-6 pt-10 pb-6 sm:mb-6 sm:px-10 sm:pt-12 lg:px-12"
        >
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-8">
            <div>
              <div className="mb-6 flex items-center gap-2.5">
                <img src={logo} alt="Dziths Chess" className="h-7 w-auto" />
                <span className="font-instrument-serif text-xl tracking-[-0.01em] text-[#fafafa]">
                  Dziths Chess
                </span>
              </div>
              <Newsletter />
            </div>

            <nav aria-label="Footer">
              <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3">
                {columns.map((col) => (
                  <div key={col.title}>
                    <h3 className="text-xs font-medium tracking-[0.08em] text-[#fafafa]/85 uppercase">
                      {col.title}
                    </h3>
                    <ul className="mt-5 space-y-3">
                      {col.links.map((l) => (
                        <li key={l.label}>
                          <a
                            href={l.href}
                            onClick={
                              l.internal
                                ? (e) => spaNavigate(e, l.href)
                                : undefined
                            }
                            {...(l.href?.startsWith("http")
                              ? {
                                  target: "_blank",
                                  rel: "noreferrer noopener",
                                }
                              : {})}
                            className="group inline-flex items-center gap-1 rounded-sm text-[15px] text-[#a3a3a3] transition-colors hover:text-[#fafafa]"
                          >
                            <span className="relative">
                              {l.label}
                              <span
                                aria-hidden="true"
                                className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[#fafafa] transition-transform duration-300 ease-out group-hover:scale-x-100"
                              />
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </nav>
          </div>

          <div className="mt-14 flex flex-col gap-4 border-t border-[#262626] pt-6 pb-4 text-sm text-[#a3a3a3] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="inline-flex items-center gap-2 text-[#fafafa]/90">
                <span className="relative flex h-2 w-2">
                  {settings.registration_open !== false && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/60 motion-reduce:hidden" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      settings.registration_open !== false
                        ? "bg-emerald-400"
                        : "bg-amber-400"
                    }`}
                  />
                </span>
                {settings.registration_label ||
                  (settings.registration_open !== false
                    ? "Pendaftaran Kelas Dibuka"
                    : "Pendaftaran Ditutup")}
              </span>
              <span>&copy; {new Date().getFullYear()} Dziths Chess</span>
            </div>
            <ul className="flex flex-wrap items-center gap-5">
              <li>{settings.location}</li>
              <li>
                <a
                  href={`https://wa.me/${settings.whatsapp_number}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="transition-colors hover:text-[#fafafa]"
                >
                  WhatsApp +{settings.whatsapp_number}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="transition-colors hover:text-[#fafafa]"
                >
                  {settings.contact_email}
                </a>
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </footer>
  );
}

export default Footer;
