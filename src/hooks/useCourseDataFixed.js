import { useState, useEffect, useCallback } from "react";
import { supabase } from "../utils/supabase";

export const CLASS_TYPES = [
  { value: "beginner", label: "Beginner (Kelas Pemula)" },
  { value: "intermediate", label: "Intermediate (Kelas Menengah)" },
  { value: "pro", label: "Pro (Kelas Profesional)" },
  { value: "offline", label: "Offline / Eksklusif" },
];

export const formatRupiah = (n) =>
  n > 0 ? `Rp ${Number(n).toLocaleString("id-ID")},-` : "Free";

// Ubah baris DB (snake_case) ke bentuk yang dipakai UI (Class.jsx)
const mapCourse = (row) => ({
  id: row.id,
  title: row.title,
  price: row.price,
  priceDisplay: formatRupiah(row.price),
  category: row.category,
  classType: row.class_type,
  materi: row.materi,
  pertemuan: row.pertemuan,
  jamPelatihan: row.jam_pelatihan,
  keterangan: row.keterangan,
  promo: row.promo,
  syarat: row.syarat,
});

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
      setCourses(data.map(mapCourse));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  return { courses, loading, error, refetch: fetchCourseData };
};
