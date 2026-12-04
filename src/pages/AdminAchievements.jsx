import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  ImageOff,
  Loader2,
  Medal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
  Upload,
  X,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import CountUp from "../components/reactbits/CountUp";
import {
  AdminPageHeader,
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

const MEDAL_OPTIONS = [
  {
    value: "gold",
    label: "Medali Emas / Juara 1",
    badge: "border border-amber-400/35 bg-amber-500/15 text-amber-200",
  },
  {
    value: "silver",
    label: "Medali Perak / Juara 2",
    badge: "border border-slate-300/25 bg-slate-400/15 text-slate-200",
  },
  {
    value: "bronze",
    label: "Medali Perunggu / Juara 3",
    badge: "border border-orange-400/35 bg-orange-500/15 text-orange-200",
  },
  {
    value: "trophy",
    label: "Trofi / Penghargaan",
    badge: "border border-[#B19EEF]/35 bg-[#B19EEF]/15 text-[#d8ccff]",
  },
];

const MEDAL_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "gold", label: "Emas" },
  { key: "silver", label: "Perak" },
  { key: "bronze", label: "Perunggu" },
  { key: "trophy", label: "Trofi" },
];

const EMPTY = {
  title: "",
  description: "",
  year: new Date().getFullYear(),
  medal: "gold",
  image_url: "",
  is_active: true,
  sort_order: 0,
};

const AdminAchievements = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [medalFilter, setMedalFilter] = useState("all");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: err } = await supabase
      .from("achievements")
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
      gold: rows.filter((r) => r.medal === "gold").length,
      withPhoto: rows.filter((r) => Boolean(r.image_url)).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (medalFilter !== "all" && r.medal !== medalFilter) return false;
      if (!q) return true;
      return `${r.title} ${r.description} ${r.year}`.toLowerCase().includes(q);
    });
  }, [rows, search, medalFilter]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadPhoto = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return setError("Ukuran foto maksimal 5 MB.");
    }
    setUploading(true);
    setError("");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: err } = await supabase.storage
      .from("achievement-photos")
      .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (err) {
      setUploading(false);
      return setError("Upload gagal: " + err.message);
    }
    const { data } = supabase.storage
      .from("achievement-photos")
      .getPublicUrl(path);
    set("image_url", data.publicUrl);
    setUploading(false);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      year: Number(form.year) || new Date().getFullYear(),
      medal: form.medal,
      image_url: (form.image_url || "").trim(),
      is_active: form.is_active,
      sort_order: Number(form.sort_order) || 0,
    };

    const { error: err } = form.id
      ? await supabase.from("achievements").update(payload).eq("id", form.id)
      : await supabase.from("achievements").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load(false);
  };

  const toggleActive = async (row) => {
    setError("");
    const { error: err } = await supabase
      .from("achievements")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)),
    );
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("achievements")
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
        eyebrow="Rekam Jejak & Trofi"
        icon={Trophy}
        title="Kelola Prestasi"
        subtitle={`${stats.active} prestasi tayang di Home dari total ${stats.total} gelar kejuaraan terdaftar.`}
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
              <span>Tambah Prestasi</span>
            </button>
          </>
        }
      />

      {/* 4-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Total Prestasi</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Aktif di Home</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.active} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Medali Emas</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={stats.gold} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Dengan Foto</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={stats.withPhoto} duration={0.7} />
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
          <div className={RB_SEG_TRACK}>
            {MEDAL_FILTERS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMedalFilter(m.key)}
                className={RB_SEG_ITEM(medalFilter === m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kejuaraan atau tahun…"
              className={RB_SEARCH_INPUT}
            />
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Gelar / Kejuaraan</th>
                  <th className="px-4 py-3 font-medium">Medali</th>
                  <th className="px-4 py-3 font-medium">Tahun</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={6} rows={6} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-sm text-neutral-500"
                    >
                      Belum ada data prestasi yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const m =
                      MEDAL_OPTIONS.find((o) => o.value === r.medal) ||
                      MEDAL_OPTIONS[0];
                    return (
                      <tr
                        key={r.id}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-500">
                          #{r.sort_order}
                        </td>
                        <td className="max-w-md px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-[#16161d]">
                              {r.image_url ? (
                                <img
                                  src={r.image_url}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <ImageOff className="h-4 w-4 text-neutral-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[#fafafa]">
                                {r.title}
                              </div>
                              <div className="mt-0.5 line-clamp-1 text-xs text-neutral-400">
                                {r.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${m.badge}`}
                          >
                            <Medal className="h-3 w-3" />
                            {m.label.split(" /")[0]}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-medium text-neutral-300">
                          {r.year}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              r.is_active
                                ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                                : "border border-white/[0.1] bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            {r.is_active ? "Aktif" : "Disembunyikan"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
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
                              onClick={() => setForm(r)}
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
        title="Hapus Prestasi?"
        message={
          deleteTarget
            ? `Prestasi "${deleteTarget.title}" akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <RbDrawer
          title={form.id ? "Edit Prestasi" : "Tambah Prestasi"}
          subtitle={
            form.id ? `ID #${form.id}` : "Tambahkan gelar / medali kejuaraan"
          }
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
          disabled={uploading}
        >
          <RbSection title="Foto Carousel (Opsional)">
            <div className="flex items-start gap-4">
              <div className="relative flex aspect-[5/4] w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-[#0a0a0e]">
                {form.image_url ? (
                  <>
                    <img
                      src={form.image_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      title="Hapus foto"
                      onClick={() => set("image_url", "")}
                      className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/75 text-white transition hover:bg-black"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <ImageOff className="h-6 w-6 text-neutral-600" />
                )}
              </div>
              <div className="flex-1 space-y-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => uploadPhoto(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/[0.18] bg-[#0a0a0e] py-4 text-sm text-neutral-300 transition hover:border-[#B19EEF]/60 hover:bg-[#B19EEF]/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#B19EEF]" />
                  ) : (
                    <Upload className="h-5 w-5 text-[#B19EEF]" />
                  )}
                  <span className="font-medium">
                    {uploading ? "Mengunggah..." : "Upload foto prestasi"}
                  </span>
                  <span className="text-xs text-neutral-500">
                    JPG, PNG, WebP • maks 5 MB
                  </span>
                </button>
                <RbField label="atau tempel URL foto">
                  <input
                    className={RB_INPUT}
                    placeholder="https://..."
                    value={form.image_url || ""}
                    onChange={(e) => set("image_url", e.target.value)}
                  />
                </RbField>
              </div>
            </div>
          </RbSection>

          <RbSection title="Detail Kejuaraan">
            <RbField label="Judul Gelar / Kejuaraan" required>
              <input
                required
                className={RB_INPUT}
                placeholder="mis. Medali Emas Catur Cepat Beregu Putra PON 2024"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </RbField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <RbField label="Kategori Medali">
                <select
                  className={RB_INPUT}
                  value={form.medal}
                  onChange={(e) => set("medal", e.target.value)}
                >
                  {MEDAL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </RbField>
              <RbField label="Tahun">
                <input
                  type="number"
                  className={RB_INPUT}
                  value={form.year}
                  onChange={(e) => set("year", e.target.value)}
                />
              </RbField>
              <RbField label="Urutan tampil">
                <input
                  type="number"
                  className={RB_INPUT}
                  value={form.sort_order}
                  onChange={(e) => set("sort_order", e.target.value)}
                />
              </RbField>
            </div>
            <RbField label="Deskripsi Singkat" required>
              <textarea
                required
                rows={4}
                className={`${RB_INPUT} leading-relaxed`}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </RbField>
          </RbSection>

          <RbSection title="Visibilitas">
            <RbToggle
              checked={form.is_active}
              onChange={(v) => set("is_active", v)}
              label="Tampilkan di halaman Home"
              description="Matikan untuk menyembunyikan kartu prestasi ini sementara"
            />
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminAchievements;
