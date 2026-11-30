import React, { useEffect, useRef, useState } from "react";
import { Medal } from "lucide-react";
import { supabase } from "../../utils/supabase";

const MEDAL_COLOR = {
  gold: "text-yellow-400",
  silver: "text-gray-300",
  bronze: "text-amber-600",
  trophy: "text-yellow-400",
};

function AchievementCard({ title, description, medal, bgColor }) {
  return (
    <div
      className={`card w-80 backdrop-blur-sm shadow-md ${bgColor} flex-shrink-0 transition-transform duration-300 hover:scale-[1.03]`}
    >
      <div className="card-body">
        <h2 className="card-title">{title}</h2>
        <p className="text-sm">{description}</p>
        <div className="card-actions justify-end">
          <span
            className={`flex items-center gap-2 ${
              MEDAL_COLOR[medal] || "text-yellow-400"
            }`}
          >
            <Medal strokeWidth={1.5} absoluteStrokeWidth />
          </span>
        </div>
      </div>
    </div>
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
    const speed = 0.7; // kecepatan gerak per frame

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
    <div className="w-full py-8">
      <div className="relative">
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
          className="flex gap-4 overflow-x-auto pb-4 px-4 scrollbar-hide"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="w-80 h-48 rounded-2xl bg-white/15 backdrop-blur-sm p-6 flex-shrink-0 animate-pulse space-y-3"
                >
                  <div className="w-5/6 h-5 bg-white/25 rounded" />
                  <div className="w-2/3 h-5 bg-white/25 rounded" />
                  <div className="w-full h-14 bg-white/15 rounded mt-3" />
                </div>
              ))
            : loopItems.map((item, index) => (
                <AchievementCard
                  key={`${item.id}-${index}`}
                  title={item.title}
                  description={item.description}
                  medal={item.medal}
                  bgColor={
                    index % 2 === 0
                      ? "bg-[#393E46]/30 text-white"
                      : "bg-white/30 text-black"
                  }
                />
              ))}
        </div>
      </div>
    </div>
  );
}

export default AchievementGrid;
