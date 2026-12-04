import React, { useEffect, useRef, useState } from "react";
import { Medal } from "lucide-react";
import { supabase } from "../../utils/supabase";
import ShinyText from "../reactbits/ShinyText";
import BlurText from "../reactbits/BlurText";
import SpotlightCard from "../reactbits/SpotlightCard";

const MEDAL_BADGE = {
  gold: { label: "Gold Medal", style: "border-amber-400/30 text-amber-300 bg-amber-400/10" },
  silver: { label: "Silver Medal", style: "border-white/25 text-white/85 bg-white/10" },
  bronze: { label: "Bronze Medal", style: "border-orange-400/30 text-orange-300 bg-orange-400/10" },
  trophy: { label: "Champion", style: "border-[#B19EEF]/35 text-[#B19EEF] bg-[#B19EEF]/10" },
};

function AchievementCard({ title, description, year, medal }) {
  const badge = MEDAL_BADGE[medal] || MEDAL_BADGE.gold;

  return (
    <SpotlightCard
      className="w-80 flex-shrink-0 p-6 transition-colors hover:border-white/25"
      spotlightColor="rgba(255, 255, 255, 0.14)"
    >
      <div className="relative z-10 flex flex-col justify-between h-full min-h-[180px]">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badge.style}`}
            >
              <Medal className="w-3.5 h-3.5" />
              {badge.label}
            </span>
            {year && (
              <span className="text-xs font-mono text-white/45">{year}</span>
            )}
          </div>
          <h3 className="text-base font-bold text-white leading-snug mb-2">
            {title}
          </h3>
        </div>
        <p className="text-xs text-white/60 leading-relaxed">{description}</p>
      </div>
    </SpotlightCard>
  );
}

function AchievementGrid() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    supabase
      .from("achievements")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true })
      .then(({ data }) => {
        setItems(data || []);
        setLoading(false);
      });
  }, []);

  // Animasi gerak horizontal otomatis (infinite marquee) yang berhenti saat di-hover / disentuh
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || loading || items.length === 0) return;

    let rafId;
    let pos = el.scrollLeft;
    const speed = 0.7;

    const step = () => {
      if (!pausedRef.current && el) {
        pos += speed;
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0 && pos >= halfWidth) {
          pos -= halfWidth;
        }
        el.scrollLeft = pos;
      } else if (el) {
        pos = el.scrollLeft;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [loading, items]);

  const loopItems = items.length > 0 ? [...items, ...items] : [];

  return (
    <section
      id="achievement"
      className="relative py-20 bg-[#060010] border-y border-white/10 overflow-hidden"
    >
      <div data-gsap="reveal" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-white/15 bg-white/[0.04] mb-4">
          <ShinyText text="Hall of Fame" speed={4} className="text-xs font-medium" />
        </div>
        <BlurText
          as="h2"
          text="Track Record & Achievements"
          delay={70}
          className="text-3xl sm:text-5xl font-bold tracking-tight text-white justify-center"
        />
        <p className="text-sm text-white/55 mt-3 max-w-xl mx-auto">
          Prestasi tingkat nasional dan internasional yang diraih Coach Dziths
          sebagai fondasi metodologi pengajaran kami.
        </p>
      </div>

      {/* Horizontal Marquee */}
      <div data-gsap="reveal" className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#060010] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#060010] to-transparent z-10" />

        <div
          ref={scrollRef}
          onMouseEnter={() => {
            pausedRef.current = true;
          }}
          onMouseLeave={() => {
            pausedRef.current = false;
          }}
          onTouchStart={() => {
            pausedRef.current = true;
          }}
          onTouchEnd={() => {
            pausedRef.current = false;
          }}
          className="flex gap-4 overflow-x-auto pb-4 px-6 scrollbar-hide"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="w-80 h-52 rounded-3xl bg-[#0b0716] border border-white/10 p-6 flex-shrink-0 animate-pulse space-y-3"
                >
                  <div className="flex justify-between">
                    <div className="w-24 h-5 bg-white/10 rounded-full" />
                    <div className="w-10 h-4 bg-white/10 rounded" />
                  </div>
                  <div className="w-5/6 h-5 bg-white/15 rounded" />
                  <div className="w-2/3 h-5 bg-white/15 rounded" />
                  <div className="w-full h-12 bg-white/[0.06] rounded mt-3" />
                </div>
              ))
            : loopItems.map((item, index) => (
                <AchievementCard
                  key={`${item.id}-${index}`}
                  title={item.title}
                  description={item.description}
                  year={item.year}
                  medal={item.medal}
                />
              ))}
        </div>
      </div>
    </section>
  );
}

export default AchievementGrid;
