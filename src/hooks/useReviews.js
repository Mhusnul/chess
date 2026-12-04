import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../utils/supabase";

/**
 * Fetch publicly visible verified-buyer reviews for a specific item type
 * ("course", "book", or "all") and compute per-item & overall rating stats.
 */
export function usePublicReviews(itemType = "all") {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("product_reviews")
      .select(
        "id, item_type, item_id, item_title, reviewer_name, reviewer_rating_label, rating, comment, image_url, created_at",
      )
      .eq("is_visible", true)
      .order("created_at", { ascending: false });

    if (itemType && itemType !== "all") {
      query = query.eq("item_type", itemType);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      setReviews(data);
    } else {
      setReviews([]);
    }
    setLoading(false);
  }, [itemType]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const statsByItemId = useMemo(() => {
    const acc = {};
    for (const r of reviews) {
      if (r.item_id == null) continue;
      const key = String(r.item_id);
      if (!acc[key]) acc[key] = { sum: 0, count: 0 };
      acc[key].sum += Number(r.rating) || 0;
      acc[key].count += 1;
    }
    const out = {};
    for (const [key, val] of Object.entries(acc)) {
      out[key] = {
        avg: Number((val.sum / val.count).toFixed(1)),
        count: val.count,
      };
    }
    return out;
  }, [reviews]);

  const summary = useMemo(() => {
    const count = reviews.length;
    if (count === 0) return { average: 0, count: 0 };
    const total = reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0);
    return {
      average: Number((total / count).toFixed(1)),
      count,
    };
  }, [reviews]);

  return { reviews, loading, statsByItemId, summary, refetch };
}

export default usePublicReviews;
