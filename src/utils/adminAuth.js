import { supabase } from "./supabase";

// Admin ditentukan lewat tabel public.admin_users (bukan user_metadata,
// karena metadata bisa diubah user sendiri).
export const isAdmin = async (userId) => {
  if (!userId) return false;
  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return !error && !!data;
};
