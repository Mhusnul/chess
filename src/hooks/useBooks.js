import { useState, useEffect, useCallback } from "react";
import { supabase } from "../utils/supabase";

// Ubah baris DB ke bentuk yang dipakai UI (Book.jsx)
export const mapBook = (row) => ({
  id: String(row.id),
  title: row.title,
  deskripsi: row.deskripsi || "Deskripsi akan segera tersedia.",
  bahasa: row.bahasa,
  price: row.price,
  category: row.category,
  cover: row.cover,
});

// Hook publik: hanya buku aktif, urut sesuai sort_order
const useBooks = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("books")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (err) {
      setError("Gagal memuat data buku: " + err.message);
      setBooks([]);
    } else {
      setError(null);
      setBooks(data.map(mapBook));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  return { books, loading, error, refetch: fetchBooks };
};

export default useBooks;
