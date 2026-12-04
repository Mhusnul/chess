import { useState, useEffect, useCallback } from "react";
import { supabase } from "../utils/supabase";

export const CLASS_TYPES = [
  { value: "beginner", label: "Beginner (Kelas Pemula)" },
  { value: "intermediate", label: "Intermediate (Kelas Menengah)" },
  { value: "pro", label: "Pro (Kelas Profesional)" },
  { value: "offline", label: "Offline / Eksklusif" },
];

export const PROMO_DISCOUNT_TYPES = [
  { value: "none", label: "Tanpa Potongan Harga (Teks / Bonus Saja)" },
  { value: "percent", label: "Diskon Persen (%)" },
  { value: "fixed", label: "Potongan Nominal (Rp)" },
];

export const formatRupiah = (n) =>
  n > 0 ? `Rp ${Number(n).toLocaleString("id-ID")},-` : "Free";

const parseDate = (val) => {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Evaluates dynamic course promo state, schedule window, and effective price
 * using the exact same rounding/discount rules as Postgres `resolve_course_effective_price`.
 */
export const evaluateCoursePromo = (row, now = new Date()) => {
  const basePrice = Math.max(0, Number(row?.price) || 0);
  const promoActive = Boolean(row?.promo_active ?? row?.promoActive);
  const promoLabel = String(row?.promo_label ?? row?.promoLabel ?? "");
  const discountType = String(
    row?.promo_discount_type ?? row?.promoDiscountType ?? "none",
  );
  const discountValue = Math.max(
    0,
    Number(row?.promo_discount_value ?? row?.promoDiscountValue) || 0,
  );
  const startDate = parseDate(row?.promo_start_at ?? row?.promoStartAt);
  const endDate = parseDate(row?.promo_end_at ?? row?.promoEndAt);

  const nowMs = now.getTime();
  const isScheduledFuture = Boolean(startDate && nowMs < startDate.getTime());
  const isExpired = Boolean(endDate && nowMs > endDate.getTime());
  const isWithinWindow = !isScheduledFuture && !isExpired;
  const isPromoActive = promoActive && isWithinWindow;

  const promoStatus = !promoActive
    ? "inactive"
    : isScheduledFuture
      ? "scheduled"
      : isExpired
        ? "expired"
        : "active";

  let discountAmount = 0;
  if (isPromoActive && discountValue > 0) {
    if (discountType === "percent") {
      const clampedPct = Math.min(100, discountValue);
      discountAmount = Math.min(
        basePrice,
        Math.round((basePrice * clampedPct) / 100),
      );
    } else if (discountType === "fixed") {
      discountAmount = Math.min(basePrice, Math.round(discountValue));
    }
  }

  const effectivePrice = Math.max(0, basePrice - discountAmount);
  const hasDiscount =
    isPromoActive && discountAmount > 0 && effectivePrice < basePrice;
  const discountPercent =
    hasDiscount && basePrice > 0
      ? Math.round((discountAmount / basePrice) * 100)
      : 0;

  const promoBonusSessions = Math.max(
    0,
    Math.min(
      20,
      Math.round(
        Number(row?.promo_bonus_sessions ?? row?.promoBonusSessions) || 0,
      ),
    ),
  );
  const promoFirstTimeOnly = Boolean(
    row?.promo_first_time_only ?? row?.promoFirstTimeOnly,
  );
  const bonusSessions = isPromoActive ? promoBonusSessions : 0;
  const hasBonusSessions = bonusSessions > 0;

  const promoText = String(row?.promo || "")
    .replace(/"/g, "")
    .trim();

  const customLabel = promoLabel.trim();
  const bonusSuffix = hasBonusSessions ? ` + ${bonusSessions} Sesi` : "";
  const promoBadge = customLabel
    ? customLabel
    : hasDiscount && discountType === "percent"
      ? `Diskon ${Math.min(100, discountValue)}%${bonusSuffix}`
      : hasDiscount && discountType === "fixed"
        ? `Hemat Rp ${Number(discountAmount).toLocaleString("id-ID")}${bonusSuffix}`
        : hasBonusSessions
          ? `+${bonusSessions} Sesi Gratis`
          : "Promo";

  const bonusLabel = hasBonusSessions
    ? promoFirstTimeOnly
      ? `+${bonusSessions} Sesi Gratis (Pembeli Pertama)`
      : `+${bonusSessions} Sesi Gratis`
    : "";

  const promoEndLabel = endDate
    ? `s.d. ${endDate.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`
    : "";

  return {
    basePrice,
    originalPrice: basePrice,
    effectivePrice,
    discountAmount,
    discountPercent,
    hasPromo: isPromoActive,
    hasDiscount,
    promoStatus,
    promoBadge,
    promoText,
    promoEndLabel,
    promoBonusSessions,
    promoFirstTimeOnly,
    bonusSessions,
    hasBonusSessions,
    bonusLabel,
    startDate,
    endDate,
  };
};

// Ubah baris DB (snake_case) ke bentuk yang dipakai UI (Course.jsx & Class.jsx)
const mapCourse = (row) => {
  const evaluated = evaluateCoursePromo(row);

  return {
    id: row.id,
    title: row.title,
    price: row.price,
    priceDisplay: formatRupiah(evaluated.effectivePrice),
    category: row.category,
    classType: row.class_type,
    materi: row.materi,
    pertemuan: row.pertemuan,
    jamPelatihan: row.jam_pelatihan,
    keterangan: row.keterangan,
    promo: row.promo,
    syarat: row.syarat,
    showOnHome: Boolean(row.show_on_home),
    isRecommended: Boolean(row.is_recommended),
    promoActive: Boolean(row.promo_active),
    promoLabel: row.promo_label || "",
    promoDiscountType: row.promo_discount_type || "none",
    promoDiscountValue: Number(row.promo_discount_value) || 0,
    promoStartAt: row.promo_start_at || null,
    promoEndAt: row.promo_end_at || null,
    promoBonusSessions: evaluated.promoBonusSessions,
    promoFirstTimeOnly: evaluated.promoFirstTimeOnly,
    bonusSessions: evaluated.bonusSessions,
    hasBonusSessions: evaluated.hasBonusSessions,
    bonusLabel: evaluated.bonusLabel,
    originalPrice: evaluated.originalPrice,
    effectivePrice: evaluated.effectivePrice,
    effectivePriceDisplay: formatRupiah(evaluated.effectivePrice),
    hasPromo: evaluated.hasPromo,
    hasDiscount: evaluated.hasDiscount,
    discountAmount: evaluated.discountAmount,
    discountPercent: evaluated.discountPercent,
    promoBadge: evaluated.promoBadge,
    promoText: evaluated.promoText,
    promoEndLabel: evaluated.promoEndLabel,
  };
};

// Hook publik: hanya kelas aktif, diurutkan sesuai sort_order
export const useCourseData = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCourseData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("courses")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (err) {
      setError(err.message);
      setCourses([]);
    } else {
      setCourses((data || []).map(mapCourse));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  return { courses, loading, error, refetch: fetchCourseData };
};
