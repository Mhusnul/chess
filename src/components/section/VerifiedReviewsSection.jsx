import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Lock,
  MessageSquarePlus,
  Star,
  X,
} from "lucide-react";
import SpotlightCard from "../reactbits/SpotlightCard";
import BlurText from "../reactbits/BlurText";
import ShinyText from "../reactbits/ShinyText";
import CountUp from "../reactbits/CountUp";
import ReviewModal from "../common/ReviewModal";
import useAuth from "../../hooks/useAuth";
import useToast from "../../hooks/useToast.jsx";
import { supabase } from "../../utils/supabase";

const spaNavigate = (href) => {
  if (window.location.pathname + window.location.search !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

const fmtDateShort = (iso) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const VerifiedReviewsSection = ({
  itemType = "course",
  reviews = [],
  summary = { average: 0, count: 0 },
  loading = false,
  onReviewSaved,
}) => {
  const { user, profile } = useAuth();
  const { showToast, ToastComponent } = useToast();

  const [verifiedItems, setVerifiedItems] = useState([]);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState("");
  const [myReviewsMap, setMyReviewsMap] = useState({});
  const [modalTarget, setModalTarget] = useState(null);
  const [lightboxImg, setLightboxImg] = useState(null);

  useEffect(() => {
    if (!lightboxImg) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxImg(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImg]);

  const loadBuyerEligibility = useCallback(async () => {
    if (!user) {
      setVerifiedItems([]);
      setMyReviewsMap({});
      return;
    }

    const [{ data: orderRows }, { data: myRevRows }] = await Promise.all([
      supabase
        .from("orders")
        .select("id, order_code, status, created_at, order_items(*)")
        .eq("user_id", user.id)
        .in("status", ["paid", "completed"])
        .order("created_at", { ascending: false }),
      supabase
        .from("product_reviews")
        .select("*")
        .eq("user_id", user.id)
        .eq("item_type", itemType),
    ]);

    const items = [];
    for (const ord of orderRows || []) {
      for (const it of ord.order_items || []) {
        if (it.item_type !== itemType) continue;
        items.push({
          ...it,
          order_code: ord.order_code,
        });
      }
    }

    const revMap = {};
    for (const r of myRevRows || []) {
      revMap[r.order_item_id] = r;
    }

    setVerifiedItems(items);
    setMyReviewsMap(revMap);
    if (items.length > 0) {
      setSelectedOrderItemId((prev) =>
        items.some((x) => String(x.id) === String(prev))
          ? prev
          : String(items[0].id),
      );
    }
  }, [user, itemType]);

  useEffect(() => {
    loadBuyerEligibility();
  }, [loadBuyerEligibility]);

  const selectedItem = verifiedItems.find(
    (it) => String(it.id) === String(selectedOrderItemId),
  );
  const selectedExistingReview = selectedItem
    ? myReviewsMap[selectedItem.id] || null
    : null;

  const isCourse = itemType === "course";
  const labelSubject = isCourse ? "Kelas" : "E-Book";
  const defaultName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "";

  return (
    <section className="relative border-t border-white/[0.06] bg-[#0a0a0a] px-4 py-20 sm:px-6 lg:px-8">
      <ToastComponent />

      <div className="mx-auto max-w-[1400px]">
        {/* Section Header + Verified Buyer Action Card */}
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/10 px-3 py-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#B19EEF]" />
              <ShinyText
                text={`Testimoni Pembeli Terverifikasi · ${labelSubject}`}
                speed={4}
                className="text-[11px] font-medium text-[#d8ccff]"
              />
            </div>

            <BlurText
              as="h2"
              text={
                isCourse
                  ? "Kata Siswa Tentang Kelas Dziths Chess"
                  : "Ulasan Pembaca Koleksi E-Book"
              }
              delay={55}
              className="mt-3 font-instrument-serif text-[clamp(2rem,3.6vw,3rem)] leading-[1.05] text-[#fafafa]"
            />

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a3a3a3]">
              Seluruh rating dan testimoni di bawah ini berasal langsung dari
              member yang telah membeli dan terverifikasi pada{" "}
              {isCourse ? "program kelas" : "koleksi buku"} terkait.
            </p>
          </div>

          {/* Summary Stat & Review Trigger */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {summary.count > 0 && (
              <div className="flex items-center gap-4 rounded-2xl border border-white/[0.09] bg-[#111116] px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <span className="font-instrument-serif text-3xl leading-none tabular-nums text-[#fafafa]">
                    {summary.average.toFixed(1)}
                  </span>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div>
                  <div className="font-mono text-xs font-semibold text-[#fafafa]">
                    <CountUp to={summary.count} duration={0.8} /> Ulasan
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    Pembeli Terverifikasi
                  </div>
                </div>
              </div>
            )}

            {user && verifiedItems.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#B19EEF]/30 bg-[#14131d] p-2">
                {verifiedItems.length > 1 && (
                  <select
                    value={selectedOrderItemId}
                    onChange={(e) => setSelectedOrderItemId(e.target.value)}
                    className="h-9 max-w-[220px] rounded-lg border border-white/10 bg-[#0a0a0e] px-2.5 text-xs text-[#fafafa] focus:border-[#B19EEF] focus:outline-none"
                  >
                    {verifiedItems.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.title} ({it.order_code})
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedItem) return;
                    setModalTarget({
                      order_item_id: selectedItem.id,
                      item_type: selectedItem.item_type,
                      title: selectedItem.title,
                      order_code: selectedItem.order_code,
                      existingReview: selectedExistingReview,
                    });
                  }}
                  className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-4 text-xs font-semibold text-[#0a0a0a] shadow-sm transition hover:brightness-105 active:scale-[0.98]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>
                    {selectedExistingReview
                      ? "Edit Testimoni Saya"
                      : `Tulis Testimoni ${labelSubject}`}
                  </span>
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#111116] px-4 py-3 text-xs text-neutral-400">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#B19EEF]" />
                <span>
                  {user
                    ? `Khusus pembeli ${labelSubject.toLowerCase()} terverifikasi.`
                    : "Khusus pembeli terverifikasi."}{" "}
                  <button
                    type="button"
                    onClick={() =>
                      spaNavigate(
                        user
                          ? "/account?tab=packages"
                          : `/login?redirect=${isCourse ? "/class" : "/book"}`,
                      )
                    }
                    className="cursor-pointer font-medium text-[#fafafa] underline decoration-white/30 underline-offset-4 hover:text-[#B19EEF]"
                  >
                    {user ? "Cek Paket Saya" : "Masuk"}
                  </button>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Reviews Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-48 animate-pulse rounded-2xl border border-white/[0.08] bg-[#111116]"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <SpotlightCard
            spotlightColor="rgba(177, 158, 239, 0.12)"
            className="rounded-2xl border-white/[0.08] bg-[#111116] p-10 text-center"
          >
            <div className="relative z-10">
              <Star className="mx-auto mb-3 h-8 w-8 text-neutral-500" />
              <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                Belum ada testimoni untuk {labelSubject.toLowerCase()} ini
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#a3a3a3]">
                Jadilah pembeli terverifikasi pertama yang membagikan ulasan dan
                pengalamanmu di halaman Akun Saya atau langsung di sini setelah
                pesanan diverifikasi.
              </p>
            </div>
          </SpotlightCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((rev) => (
              <SpotlightCard
                key={rev.id}
                spotlightColor="rgba(177, 158, 239, 0.14)"
                className="flex flex-col justify-between rounded-2xl border-white/[0.09] bg-[#111116] p-5 sm:p-6"
              >
                <div className="relative z-10">
                  {rev.image_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImg({
                          url: rev.image_url,
                          title: rev.item_title || rev.reviewer_name,
                        })
                      }
                      className="mb-4 block h-44 w-full cursor-zoom-in overflow-hidden rounded-xl border border-white/[0.08] bg-black/40"
                    >
                      <img
                        src={rev.image_url}
                        alt={`Foto testimoni ${rev.reviewer_name}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </button>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }, (_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx < rev.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-neutral-700"
                          }`}
                        />
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Terverifikasi
                    </span>
                  </div>

                  {rev.item_title && (
                    <span className="mt-3 inline-block rounded-md border border-[#B19EEF]/25 bg-[#B19EEF]/10 px-2 py-0.5 text-[11px] font-medium capitalize text-[#d8ccff]">
                      {rev.item_title}
                    </span>
                  )}

                  <p className="mt-3 text-sm leading-relaxed text-neutral-200">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="relative z-10 mt-5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-xs font-semibold uppercase text-[#d8ccff]">
                      {(rev.reviewer_name || "M")[0]}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#fafafa]">
                        {rev.reviewer_name}
                      </p>
                      {rev.reviewer_rating_label && (
                        <p className="truncate font-mono text-[11px] text-[#B19EEF]">
                          {rev.reviewer_rating_label}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-neutral-500">
                    {fmtDateShort(rev.created_at)}
                  </span>
                </div>
              </SpotlightCard>
            ))}
          </div>
        )}
      </div>

      <ReviewModal
        open={Boolean(modalTarget)}
        onClose={() => setModalTarget(null)}
        target={modalTarget}
        defaultName={defaultName}
        defaultRatingLabel={profile?.chess_rating || ""}
        onSaved={async () => {
          showToast("Testimoni berhasil disimpan!", "success");
          await loadBuyerEligibility();
          await onReviewSaved?.();
        }}
      />

      {/* Lightbox Modal for Review Photo */}
      <AnimatePresence>
        {lightboxImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImg(null)}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#111116]"
            >
              <button
                type="button"
                aria-label="Tutup foto"
                onClick={() => setLightboxImg(null)}
                className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={lightboxImg.url}
                alt={lightboxImg.title}
                className="max-h-[85vh] w-auto max-w-full object-contain"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default VerifiedReviewsSection;
