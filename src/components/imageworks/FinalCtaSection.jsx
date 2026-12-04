import { useEffect, useState } from "react";
import { ArrowRight, Medal } from "lucide-react";
import { supabase } from "../../utils/supabase";
import { DotField } from "./DotField";
import { CHESS_PHOTO_MAP } from "./photos";
import { Reveal } from "./Reveal";
import ConcaveCarousel from "../reactbits/ConcaveCarousel";
import ScrollChessCrown from "../reactbits/ScrollChessCrown";

const FALLBACK_PHOTOS = [
  CHESS_PHOTO_MAP.chessPlayer3,
  CHESS_PHOTO_MAP.chessPlayer2,
  CHESS_PHOTO_MAP.chessPlayer1,
  CHESS_PHOTO_MAP.chessPlayer,
  CHESS_PHOTO_MAP.chessPlayer5,
  CHESS_PHOTO_MAP.pionBoard,
];

const MEDAL_LABEL = {
  gold: "Medali Emas",
  silver: "Medali Perak",
  bronze: "Medali Perunggu",
  trophy: "Juara & Penghargaan",
};

const FALLBACK_ACHIEVEMENTS = [
  {
    src: CHESS_PHOTO_MAP.chessPlayer3,
    alt: "POMNAS Jateng 2025 (2025)",
    title: "POMNAS Jateng 2025",
    subtitle: "Medali Emas · 2025",
    description:
      "Menyapu bersih tiga medali emas pada nomor catur kilat, cepat, dan klasik beregu di POMNAS Jawa Tengah 2025.",
    medal: "gold",
    year: 2025,
  },
  {
    src: CHESS_PHOTO_MAP.chessPlayer2,
    alt: "ASEAN University Games 2024 (2024)",
    title: "ASEAN University Games",
    subtitle: "Medali Emas · 2024",
    description:
      "Tampil gemilang di tingkat regional ASEAN dengan koleksi tiga medali emas dan dua medali perak.",
    medal: "gold",
    year: 2024,
  },
  {
    src: CHESS_PHOTO_MAP.chessPlayer1,
    alt: "PON XX Aceh–Sumut 2024 (2024)",
    title: "PON XX Aceh–Sumut",
    subtitle: "Medali Emas · 2024",
    description:
      "Meraih medali emas dan perak pada Pekan Olahraga Nasional (PON) XX di Aceh–Sumut.",
    medal: "gold",
    year: 2024,
  },
  {
    src: CHESS_PHOTO_MAP.chessPlayer,
    alt: "Asian Junior Championship 2022 (2022)",
    title: "Asian Junior Championship",
    subtitle: "Juara & Penghargaan · 2022",
    description:
      "Berprestasi pada ajang Asian Junior Chess Championship 2022 di Filipina.",
    medal: "trophy",
    year: 2022,
  },
  {
    src: CHESS_PHOTO_MAP.chessPlayer5,
    alt: "ASEAN Youth Chess Rapid 2022 (2022)",
    title: "ASEAN Youth Chess Rapid",
    subtitle: "Medali Perunggu · 2022",
    description:
      "Menambah koleksi medali internasional dengan raihan perunggu pada ASEAN Youth Chess Rapid 2022.",
    medal: "bronze",
    year: 2022,
  },
  {
    src: CHESS_PHOTO_MAP.pionBoard,
    alt: "Juara 1 Kejurnas Junior Putra A 2021 (2021)",
    title: "Kejurnas Junior Putra A",
    subtitle: "Medali Emas · 2021",
    description:
      "Menjuarai Kejuaraan Nasional Catur Junior Putra A 2021 dan mengukuhkan gelar Candidate Master.",
    medal: "gold",
    year: 2021,
  },
];

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

export function FinalCtaSection() {
  const [items, setItems] = useState(FALLBACK_ACHIEVEMENTS);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;

    supabase
      .from("achievements")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true })
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return;

        const mapped = data.map((row, index) => {
          const medalLabel = MEDAL_LABEL[row.medal] || "Prestasi";
          const subtitle = row.year
            ? `${medalLabel} · ${row.year}`
            : medalLabel;
          return {
            src:
              row.image_url ||
              row.photo_url ||
              row.image ||
              row.photo ||
              row.cover ||
              FALLBACK_PHOTOS[index % FALLBACK_PHOTOS.length],
            alt: row.year ? `${row.title} (${row.year})` : row.title,
            title: row.title,
            subtitle,
            description: row.description || "",
            medal: row.medal || "gold",
            year: row.year || "",
          };
        });

        setItems(mapped);
        setActiveIndex(0);
      });

    return () => {
      active = false;
    };
  }, []);

  const currentItem = items[activeIndex % Math.max(items.length, 1)] ?? items[0];

  return (
    <section
      id="achievement"
      aria-labelledby="cta-heading"
      className="relative overflow-hidden bg-[#0a0a0a] pt-16 pb-28 sm:pt-20 sm:pb-36"
    >
      <DotField stageId="cta-copy" alpha={0.55} />

      <div className="relative z-20 mx-auto max-w-[1440px] px-4 text-center sm:px-6 mb-16 sm:mb-20 lg:mb-24">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0a0a0a]/90 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-neutral-100 shadow-[0_8px_28px_rgba(0,0,0,0.9)]">
          <Medal className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
          <span>Hall of Fame · Prestasi</span>
        </div>
        <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-neutral-200 drop-shadow-[0_2px_12px_rgba(0,0,0,1)]">
          Rekam jejak kejuaraan nasional &amp; internasional Coach CM Dziththauly
          Ramadhan.
        </p>
      </div>

      <div className="relative w-full mb-4 sm:mb-6">
        <ScrollChessCrown className="pointer-events-none absolute inset-x-0 -top-24 sm:-top-28 lg:-top-32 z-[1] mx-auto h-[340px] sm:h-[420px] lg:h-[480px] w-full max-w-[1100px]" />
        <div className="relative z-10 w-full h-[380px] sm:h-[460px] lg:h-[520px]">
          <ConcaveCarousel
            items={items}
            backgroundColor="transparent"
            aspect={1.25}
            size={0.5}
            curvature={0.72}
            reflection={0.14}
            dim={0.35}
            autoplay="drift"
            speed={0.16}
            draggable={true}
            wheel={false}
            captions={true}
            controls={true}
            onIndexChange={setActiveIndex}
            className="text-[#fafafa]"
          />
        </div>
      </div>

      {currentItem?.description ? (
        <p className="relative z-10 mx-auto max-w-xl px-4 text-center text-xs sm:text-sm leading-relaxed text-[#a3a3a3] min-h-[2.75rem] mb-12 sm:mb-16">
          {currentItem.description}
        </p>
      ) : (
        <div className="mb-12 sm:mb-16" />
      )}

      <div
        id="cta-copy"
        className="relative z-10 mx-auto max-w-[1440px] px-4 text-center sm:px-6"
      >
        <Reveal inView y={12} scale={0.96} duration={1}>
          <div id="cta-stage">
            <h2
              id="cta-heading"
              className="mx-auto max-w-4xl font-instrument-serif font-normal text-[clamp(2.75rem,5.6vw,4.75rem)] leading-[1.0] tracking-[-0.025em] text-balance text-[#fafafa]"
            >
              Langkah terbaikmu,
              <br className="hidden sm:block" /> dimulai hari ini.
            </h2>
          </div>
        </Reveal>
        <Reveal inView delay={0.1} y={12} scale={0.96} duration={1}>
          <p className="mx-auto mt-7 max-w-md text-[15px] leading-7 text-[#a3a3a3] sm:text-base">
            Pilih program kelas catur atau jelajahi koleksi e-book pilihan
            bersama Coach CM Dziththauly Ramadhan.
          </p>
        </Reveal>
        <Reveal
          inView
          delay={0.18}
          y={12}
          scale={0.96}
          duration={1}
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <a
            href="/class"
            onClick={(e) => spaNavigate(e, "/class")}
            className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-xl bg-[#fafafa] pr-4 pl-5 text-[15px] font-medium text-[#0a0a0a] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_12px_32px_-14px_rgba(0,0,0,0.45)] transition-[transform,opacity] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
          >
            Mulai Belajar Catur
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </a>
          <a
            href="/contact"
            onClick={(e) => spaNavigate(e, "/contact")}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-white/[0.1] px-5 text-[15px] font-medium text-[#fafafa] transition-colors hover:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Hubungi Coach
          </a>
        </Reveal>
      </div>
    </section>
  );
}
