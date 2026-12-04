import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Home,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import CountUp from "../components/reactbits/CountUp";
import {
  AdminPageHeader,
  RB_ACCENT_BTN,
  RB_DANGER_BTN,
  RB_INPUT,
  RB_PANEL,
  RB_PANEL_BODY,
  RB_PANEL_HEAD,
  RB_PRIMARY_BTN,
  RB_SEARCH_INPUT,
  RB_SECONDARY_BTN,
  RB_SEG_ITEM,
  RB_SEG_TRACK,
  RbConfirmModal,
  RbDrawer,
  RbField,
  RbSection,
  RbTableSkeleton,
  RbToggle,
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import {
  CLASS_TYPES,
  PROMO_DISCOUNT_TYPES,
  evaluateCoursePromo,
  formatRupiah,
} from "../hooks/useCourseDataFixed";

const EMPTY = {
  title: "",
  price: 0,
  category: "",
  class_type: "beginner",
  materi: "",
  pertemuan: "1x pertemuan",
  jam_pelatihan: "60 menit",
  keterangan: "Online via Zoom & Gmeet",
  promo: "",
  promo_active: false,
  promo_label: "",
  promo_discount_type: "none",
  promo_discount_value: 0,
  promo_bonus_sessions: 0,
  promo_first_time_only: false,
  promo_start_at: "",
  promo_end_at: "",
  syarat: "",
  is_active: true,
  show_on_home: false,
  is_recommended: false,
  sort_order: 0,
};

const STATUS_TABS = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "promo", label: "Promo" },
  { key: "hidden", label: "Draft" },
];

const CLASS_TYPE_LABELS = CLASS_TYPES.reduce((acc, t) => {
  acc[t.value] = t.label;
  return acc;
}, {});

const toDatetimeLocal = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

const fromDatetimeLocal = (val) => {
  const s = String(val || "").trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const AdminCourses = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: err } = await supabase
      .from("courses")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const stats = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((r) => r.is_active).length,
      promo: rows.filter((r) => evaluateCoursePromo(r).hasPromo).length,
      home: rows.filter((r) => r.show_on_home).length,
      recommended: rows.filter((r) => r.is_recommended).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === "active" && !r.is_active) return false;
      if (statusFilter === "promo" && !r.promo_active) return false;
      if (statusFilter === "hidden" && r.is_active) return false;
      if (typeFilter !== "all" && r.class_type !== typeFilter) return false;
      if (!q) return true;
      return `${r.title} ${r.category} ${r.class_type} ${r.materi || ""} ${
        r.promo || ""
      } ${r.promo_label || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [rows, search, statusFilter, typeFilter]);

  const drawerPromoPreview = useMemo(
    () => (form ? evaluateCoursePromo(form) : null),
    [form],
  );

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const openEdit = (row) => {
    setForm({
      ...EMPTY,
      ...row,
      promo_active: Boolean(row.promo_active),
      promo_label: row.promo_label || "",
      promo_discount_type: row.promo_discount_type || "none",
      promo_discount_value: Number(row.promo_discount_value) || 0,
      promo_bonus_sessions: Number(row.promo_bonus_sessions) || 0,
      promo_first_time_only: Boolean(row.promo_first_time_only),
      promo_start_at: toDatetimeLocal(row.promo_start_at),
      promo_end_at: toDatetimeLocal(row.promo_end_at),
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const { id, created_at, updated_at, ...payload } = form;
    payload.price = Math.max(0, Number(payload.price) || 0);
    payload.sort_order = Number(payload.sort_order) || 0;
    payload.show_on_home = Boolean(payload.show_on_home);
    payload.is_recommended = Boolean(payload.is_recommended);

    const discountType = ["none", "percent", "fixed"].includes(
      payload.promo_discount_type,
    )
      ? payload.promo_discount_type
      : "none";
    payload.promo_active = Boolean(payload.promo_active);
    payload.promo_label = (payload.promo_label || "").trim();
    payload.promo_discount_type = discountType;
    payload.promo_discount_value =
      discountType === "none"
        ? 0
        : Math.max(
            0,
            Math.min(
              discountType === "percent" ? 100 : 100000000,
              Math.round(Number(payload.promo_discount_value) || 0),
            ),
          );
    payload.promo_start_at = fromDatetimeLocal(payload.promo_start_at);
    payload.promo_end_at = fromDatetimeLocal(payload.promo_end_at);
    payload.promo_bonus_sessions = Math.max(
      0,
      Math.min(20, Math.round(Number(payload.promo_bonus_sessions) || 0)),
    );
    payload.promo_first_time_only = Boolean(payload.promo_first_time_only);

    const { error: err } = id
      ? await supabase.from("courses").update(payload).eq("id", id)
      : await supabase.from("courses").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load(false);
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("courses")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    load(false);
  };

  const toggleActive = async (row) => {
    setError("");
    const { error: err } = await supabase
      .from("courses")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)),
    );
  };

  const togglePromo = async (row) => {
    setError("");
    const next = !row.promo_active;
    const { error: err } = await supabase
      .from("courses")
      .update({ promo_active: next })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, promo_active: next } : r)),
    );
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Manajemen Kurikulum & Promo"
        icon={GraduationCap}
        title="Kelola Kelas"
        subtitle={`${stats.active} paket aktif • ${stats.promo} promo sedang berjalan dari total ${stats.total} kelas.`}
        actions={
          <>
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
            <button
              type="button"
              onClick={() => setForm({ ...EMPTY, sort_order: rows.length + 1 })}
              className={`${RB_PRIMARY_BTN} h-9`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Kelas</span>
            </button>
          </>
        }
      />

      {/* 5-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Total Paket</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Aktif di Web</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.active} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Promo Aktif</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-200">
              <CountUp to={stats.promo} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Tampil di Home</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={stats.home} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Rekomendasi</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={stats.recommended} duration={0.7} />
            </p>
          </div>
        </div>
      </SpotlightCard>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-2">
            <div className={RB_SEG_TRACK}>
              {STATUS_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setStatusFilter(t.key)}
                  className={RB_SEG_ITEM(statusFilter === t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter tipe kelas"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.1] bg-[#0a0a0e] px-2.5 text-xs font-medium text-[#fafafa] [color-scheme:dark] transition hover:border-white/20 focus:border-[#B19EEF] focus:outline-none"
            >
              <option value="all">Semua Tipe</option>
              {CLASS_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, kategori, promo…"
              className={RB_SEARCH_INPUT}
            />
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Kelas</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Durasi</th>
                  <th className="px-4 py-3 font-medium">Harga</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={7} rows={6} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-sm text-neutral-500"
                    >
                      Tidak ada kelas yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const promo = evaluateCoursePromo(r);

                    return (
                      <tr
                        key={r.id}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-500">
                          #{r.sort_order}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium capitalize text-[#fafafa]">
                            {r.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
                              {CLASS_TYPE_LABELS[r.class_type] || r.class_type}
                            </span>
                            {r.show_on_home && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/12 px-2 py-0.5 text-[10px] font-medium text-[#d8ccff]">
                                <Home className="h-2.5 w-2.5" />
                                Home
                              </span>
                            )}
                            {r.is_recommended && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                                <Sparkles className="h-2.5 w-2.5" />
                                Rekomendasi
                              </span>
                            )}
                            {promo.promoStatus === "active" && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                                <Tag className="h-2.5 w-2.5" />
                                {promo.promoBadge}
                              </span>
                            )}
                            {promo.hasBonusSessions && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                                +{promo.bonusSessions} Sesi
                                {promo.promoFirstTimeOnly ? " · Pembeli 1" : ""}
                              </span>
                            )}
                            {promo.promoStatus === "scheduled" && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                                <Clock className="h-2.5 w-2.5" />
                                Promo Terjadwal
                              </span>
                            )}
                            {promo.promoStatus === "expired" && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-red-400/25 bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-200">
                                <Clock className="h-2.5 w-2.5" />
                                Promo Berakhir
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-neutral-300">
                          {r.category || "-"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-neutral-400">
                          {r.pertemuan} • {r.jam_pelatihan}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs">
                          {promo.hasDiscount ? (
                            <div className="space-y-0.5">
                              <div className="text-[11px] text-neutral-500 line-through">
                                {formatRupiah(promo.originalPrice)}
                              </div>
                              <div className="font-semibold text-emerald-300">
                                {formatRupiah(promo.effectivePrice)}
                              </div>
                            </div>
                          ) : (
                            <span className="font-semibold text-[#fafafa]">
                              {formatRupiah(r.price)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              r.is_active
                                ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                                : "border border-white/[0.1] bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            {r.is_active ? "Aktif" : "Draft"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              title={
                                r.promo_active
                                  ? "Nonaktifkan Promo"
                                  : "Aktifkan Promo"
                              }
                              onClick={() => togglePromo(r)}
                              className={`${
                                r.promo_active ? RB_ACCENT_BTN : RB_SECONDARY_BTN
                              } h-7 w-7 px-0`}
                            >
                              <Tag
                                className={`h-3.5 w-3.5 ${
                                  r.promo_active
                                    ? "text-emerald-300"
                                    : "text-neutral-500"
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              title={r.is_active ? "Sembunyikan" : "Tampilkan"}
                              onClick={() => toggleActive(r)}
                              className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                            >
                              {r.is_active ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-300" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 text-neutral-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEdit(r)}
                              className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#B19EEF]" />
                            </button>
                            <button
                              type="button"
                              title="Hapus"
                              onClick={() => setDeleteTarget(r)}
                              className={`${RB_DANGER_BTN} h-7 w-7 px-0`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <RbConfirmModal
        open={!!deleteTarget}
        title="Hapus Paket Kelas?"
        message={
          deleteTarget
            ? `Kelas "${deleteTarget.title}" (${deleteTarget.pertemuan}, ${deleteTarget.jam_pelatihan}) akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <RbDrawer
          title={form.id ? "Edit Kelas" : "Tambah Kelas"}
          subtitle={form.id ? `ID #${form.id}` : "Isi detail paket kelas baru"}
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
        >
          <RbSection title="Informasi Utama">
            <RbField label="Nama Kelas" required>
              <input
                required
                className={RB_INPUT}
                placeholder="mis. pawn class"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </RbField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField label="Tipe Kelas" required hint="Kartu di halaman Kelas">
                <select
                  required
                  className={RB_INPUT}
                  value={form.class_type}
                  onChange={(e) => set("class_type", e.target.value)}
                >
                  {CLASS_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </RbField>
              <RbField label="Kategori" required hint="Label di kartu">
                <input
                  required
                  className={RB_INPUT}
                  placeholder="beginner player"
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                />
              </RbField>
            </div>
          </RbSection>

          <RbSection title="Harga & Jadwal">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField
                label="Harga Normal (Rp)"
                required
                hint={formatRupiah(Number(form.price) || 0)}
              >
                <input
                  required
                  type="number"
                  min="0"
                  step="1000"
                  className={RB_INPUT}
                  value={form.price}
                  onChange={(e) => set("price", e.target.value)}
                />
              </RbField>
              <RbField label="Urutan tampil" hint="Kecil tampil duluan">
                <input
                  type="number"
                  className={RB_INPUT}
                  value={form.sort_order}
                  onChange={(e) => set("sort_order", e.target.value)}
                />
              </RbField>
              <RbField label="Pertemuan">
                <input
                  className={RB_INPUT}
                  placeholder="1x pertemuan"
                  value={form.pertemuan}
                  onChange={(e) => set("pertemuan", e.target.value)}
                />
              </RbField>
              <RbField label="Durasi per sesi">
                <input
                  className={RB_INPUT}
                  placeholder="60 menit"
                  value={form.jam_pelatihan}
                  onChange={(e) => set("jam_pelatihan", e.target.value)}
                />
              </RbField>
            </div>
            <RbField label="Lokasi / Platform">
              <input
                className={RB_INPUT}
                placeholder="Online via Zoom & Gmeet"
                value={form.keterangan}
                onChange={(e) => set("keterangan", e.target.value)}
              />
            </RbField>
          </RbSection>

          <RbSection title="Promo Dinamis">
            <RbToggle
              checked={Boolean(form.promo_active)}
              onChange={(v) => set("promo_active", v)}
              label="Aktifkan Promo"
              description="Tampilkan badge promo & hitung harga diskon otomatis sampai checkout"
            />

            <RbField label="Label Badge Promo" hint="Kosong = otomatis">
              <input
                className={RB_INPUT}
                placeholder="mis. Diskon Awal Bulan / Flash Sale"
                value={form.promo_label}
                onChange={(e) => set("promo_label", e.target.value)}
              />
            </RbField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField label="Tipe Potongan">
                <select
                  className={RB_INPUT}
                  value={form.promo_discount_type}
                  onChange={(e) => set("promo_discount_type", e.target.value)}
                >
                  {PROMO_DISCOUNT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </RbField>

              <RbField
                label={
                  form.promo_discount_type === "percent"
                    ? "Nilai Diskon (%)"
                    : "Potongan Nominal (Rp)"
                }
                hint={
                  form.promo_discount_type === "percent"
                    ? "0–100%"
                    : form.promo_discount_type === "fixed"
                      ? formatRupiah(Number(form.promo_discount_value) || 0)
                      : "Tidak aktif"
                }
              >
                <input
                  type="number"
                  min="0"
                  max={form.promo_discount_type === "percent" ? 100 : undefined}
                  step={form.promo_discount_type === "percent" ? 1 : 5000}
                  disabled={form.promo_discount_type === "none"}
                  className={RB_INPUT}
                  value={form.promo_discount_value}
                  onChange={(e) => set("promo_discount_value", e.target.value)}
                />
              </RbField>
            </div>

            {drawerPromoPreview && (
              <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                    Pratinjau Harga Promo
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                      drawerPromoPreview.promoStatus === "active"
                        ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                        : drawerPromoPreview.promoStatus === "scheduled"
                          ? "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                          : drawerPromoPreview.promoStatus === "expired"
                            ? "border border-red-400/25 bg-red-500/10 text-red-200"
                            : "border border-white/[0.1] bg-white/[0.04] text-neutral-400"
                    }`}
                  >
                    <Tag className="h-2.5 w-2.5" />
                    {drawerPromoPreview.promoStatus === "active"
                      ? drawerPromoPreview.promoBadge
                      : drawerPromoPreview.promoStatus === "scheduled"
                        ? "Terjadwal (Belum Mulai)"
                        : drawerPromoPreview.promoStatus === "expired"
                          ? "Periode Berakhir"
                          : "Promo Nonaktif"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <span className="block text-[11px] text-neutral-500">
                      Normal
                    </span>
                    <span className="font-mono text-neutral-300">
                      {formatRupiah(drawerPromoPreview.originalPrice)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-neutral-500">
                      Potongan
                    </span>
                    <span className="font-mono text-emerald-300">
                      -{formatRupiah(drawerPromoPreview.discountAmount)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-neutral-500">
                      Harga Akhir
                    </span>
                    <span className="font-mono font-semibold text-[#fafafa]">
                      {formatRupiah(drawerPromoPreview.effectivePrice)}
                    </span>
                  </div>
                </div>
                {drawerPromoPreview.hasBonusSessions && (
                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px] text-emerald-300">
                    <span>Bonus Kuota Booking</span>
                    <span className="font-medium">
                      {drawerPromoPreview.bonusLabel}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField
                label="Bonus Pertemuan Gratis (Sesi)"
                hint="0 = tidak ada bonus"
              >
                <input
                  type="number"
                  min="0"
                  max="20"
                  className={RB_INPUT}
                  value={form.promo_bonus_sessions}
                  onChange={(e) => set("promo_bonus_sessions", e.target.value)}
                />
              </RbField>
              <div className="flex items-end">
                <RbToggle
                  checked={Boolean(form.promo_first_time_only)}
                  onChange={(v) => set("promo_first_time_only", v)}
                  label="Khusus Pembeli Pertama"
                  description="Hanya 1x pada order kelas pertama akun"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField label="Mulai Berlaku (Opsional)">
                <input
                  type="datetime-local"
                  className={RB_INPUT}
                  value={form.promo_start_at}
                  onChange={(e) => set("promo_start_at", e.target.value)}
                />
              </RbField>
              <RbField label="Berakhir Pada (Opsional)">
                <input
                  type="datetime-local"
                  className={RB_INPUT}
                  value={form.promo_end_at}
                  onChange={(e) => set("promo_end_at", e.target.value)}
                />
              </RbField>
            </div>

            <RbField label="Keterangan / Bonus Promo">
              <input
                className={RB_INPUT}
                placeholder="mis. Free 1x pertemuan untuk pembelian pertama"
                value={form.promo}
                onChange={(e) => set("promo", e.target.value)}
              />
            </RbField>
          </RbSection>

          <RbSection title="Konten">
            <RbField label="Materi" hint="Satu baris per poin">
              <textarea
                rows={7}
                className={`${RB_INPUT} leading-relaxed`}
                placeholder={"1. Chess Strategy\n2. Opening Course"}
                value={form.materi}
                onChange={(e) => set("materi", e.target.value)}
              />
            </RbField>
            <RbField label="Syarat">
              <input
                className={RB_INPUT}
                value={form.syarat}
                onChange={(e) => set("syarat", e.target.value)}
              />
            </RbField>
          </RbSection>

          <RbSection title="Visibilitas">
            <RbToggle
              checked={form.is_active}
              onChange={(v) => set("is_active", v)}
              label="Tampilkan di website"
              description="Matikan untuk menyimpan sebagai draft"
            />
            <RbToggle
              checked={Boolean(form.show_on_home)}
              onChange={(v) => set("show_on_home", v)}
              label="Tampilkan di halaman Home"
              description="Tampilkan kelas ini di daftar paket unggulan halaman utama"
            />
            <RbToggle
              checked={Boolean(form.is_recommended)}
              onChange={(v) => set("is_recommended", v)}
              label="Tandai sebagai Rekomendasi"
              description="Beri sorotan dan badge Rekomendasi di Home & halaman Kelas"
            />
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminCourses;
