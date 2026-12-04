import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import CountUp from "../components/reactbits/CountUp";
import {
  AdminPageHeader,
  RB_DANGER_BTN,
  RB_PANEL,
  RB_PANEL_BODY,
  RB_PANEL_HEAD,
  RB_SEARCH_INPUT,
  RB_SECONDARY_BTN,
  RB_SEG_ITEM,
  RB_SEG_TRACK,
  RbConfirmModal,
  RbTableSkeleton,
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const AdminReviews = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: err } = await supabase
      .from("product_reviews")
      .select("*")
      .order("created_at", { ascending: false });
    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const stats = useMemo(() => {
    const courseCount = rows.filter((r) => r.item_type === "course").length;
    const bookCount = rows.filter((r) => r.item_type === "book").length;
    const avg =
      rows.length > 0
        ? (
            rows.reduce((s, r) => s + (Number(r.rating) || 0), 0) / rows.length
          ).toFixed(1)
        : "0.0";
    return { total: rows.length, courseCount, bookCount, avg };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (typeFilter === "all" || r.item_type === typeFilter) &&
        (!q ||
          `${r.reviewer_name} ${r.item_title} ${r.comment} ${r.reviewer_rating_label}`
            .toLowerCase()
            .includes(q)),
    );
  }, [rows, search, typeFilter]);

  const toggleVisible = async (row) => {
    setError("");
    const { error: err } = await supabase
      .from("product_reviews")
      .update({ is_visible: !row.is_visible })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) =>
        r.id === row.id ? { ...r, is_visible: !r.is_visible } : r,
      ),
    );
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("product_reviews")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    load(false);
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Moderasi Ulasan Terverifikasi"
        icon={Star}
        title="Testimoni Pembeli"
        subtitle="Semua testimoni berasal dari pembeli terverifikasi. Atur visibilitas atau tinjau foto ulasan di sini."
        actions={
          <button
            type="button"
            disabled={refreshing}
            onClick={() => load(true)}
            className={`${RB_SECONDARY_BTN} h-9`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#B19EEF] ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            <span>{refreshing ? "Memuat…" : "Refresh"}</span>
          </button>
        }
      />

      {/* 4-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Total Testimoni</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Rata-rata Rating</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              ★ {stats.avg}
              <span className="text-base text-neutral-500">/5</span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Ulasan Kelas</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={stats.courseCount} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Ulasan Buku</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.bookCount} duration={0.7} />
            </p>
          </div>
        </div>
      </SpotlightCard>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <section className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pembeli, produk, atau isi ulasan…"
                className={`${RB_SEARCH_INPUT} w-56 sm:w-64`}
              />
            </div>

            <div className={RB_SEG_TRACK}>
              {[
                { key: "all", label: "Semua" },
                { key: "course", label: "Kelas" },
                { key: "book", label: "Buku" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTypeFilter(t.key)}
                  className={RB_SEG_ITEM(typeFilter === t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <span className="font-mono text-xs tabular-nums text-neutral-400">
            {filtered.length} ulasan
          </span>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  <th className="px-4 py-3 font-medium">Pembeli</th>
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Rating</th>
                  <th className="px-4 py-3 font-medium">Testimoni</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={7} rows={6} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-neutral-500"
                    >
                      Belum ada testimoni masuk.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr
                      key={r.id}
                      className="align-top transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-xs font-semibold uppercase text-[#d8ccff]">
                            {(r.reviewer_name || "M")[0]}
                          </span>
                          <div>
                            <div className="font-semibold text-[#fafafa]">
                              {r.reviewer_name}
                            </div>
                            {r.reviewer_rating_label && (
                              <div className="font-mono text-[11px] text-[#B19EEF]">
                                {r.reviewer_rating_label}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-neutral-300">
                          {r.item_type === "course" ? (
                            <GraduationCap className="h-3 w-3 text-[#B19EEF]" />
                          ) : (
                            <BookOpen className="h-3 w-3 text-[#B19EEF]" />
                          )}
                          {r.item_type === "course" ? "Kelas" : "Buku"}
                        </span>
                        <div className="mt-1 font-medium capitalize text-[#fafafa]">
                          {r.item_title}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5">
                          {Array.from({ length: 5 }, (_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3.5 w-3.5 ${
                                idx < r.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-neutral-700"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="ml-1.5 font-mono text-[11px] text-amber-200">
                          {r.rating}/5
                        </span>
                      </td>

                      <td className="max-w-md px-4 py-3.5 text-neutral-300">
                        <p className="line-clamp-3 leading-relaxed">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                        {r.image_url && (
                          <a
                            href={r.image_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-block"
                          >
                            <img
                              src={r.image_url}
                              alt={`Foto testimoni ${r.reviewer_name}`}
                              className="h-14 w-20 rounded-lg border border-white/10 object-cover transition hover:opacity-85"
                            />
                          </a>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                            r.is_visible
                              ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
                              : "border-white/10 bg-white/[0.04] text-neutral-400"
                          }`}
                        >
                          {r.is_visible ? "Tampil" : "Disembunyikan"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-neutral-400">
                        {fmtDate(r.created_at)}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            title={r.is_visible ? "Sembunyikan" : "Tampilkan"}
                            onClick={() => toggleVisible(r)}
                            className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
                          >
                            {r.is_visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-neutral-500" />
                            )}
                          </button>
                          <button
                            type="button"
                            title="Hapus"
                            onClick={() => setDeleteTarget(r)}
                            className={`${RB_DANGER_BTN} h-8 w-8 px-0`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <RbConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Testimoni?"
        message={
          deleteTarget
            ? `Testimoni dari "${deleteTarget.reviewer_name}" untuk "${deleteTarget.item_title}" akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />
    </AdminLayout>
  );
};

export default AdminReviews;
