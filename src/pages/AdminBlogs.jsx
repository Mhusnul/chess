import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Eye,
  EyeOff,
  ImageOff,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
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
import RichTextEditor from "../components/admin/RichTextEditor";
import { stripHtml } from "../utils/blogContent";

const DEFAULT_CATEGORIES = [
  "Tips & Strategi",
  "Opening",
  "Middlegame",
  "Endgame",
  "Turnamen",
  "Berita Catur",
];

export const slugify = (text = "") =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const estimateReadTime = (html = "") => {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
};

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const EMPTY = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "Tips & Strategi",
  author: "Coach Dziths",
  cover: "",
  read_time: 4,
  is_published: true,
  slugTouched: false,
};

const AdminBlogs = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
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
      .from("blogs")
      .select("*")
      .order("published_at", { ascending: false })
      .order("id", { ascending: false });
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
      published: rows.filter((r) => r.is_published).length,
      draft: rows.filter((r) => !r.is_published).length,
    }),
    [rows],
  );

  const categories = useMemo(
    () => [
      "All",
      ...new Set([
        ...DEFAULT_CATEGORIES,
        ...rows.map((r) => r.category).filter(Boolean),
      ]),
    ],
    [rows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (catFilter === "All" || r.category === catFilter) &&
        (!q ||
          `${r.title} ${r.slug} ${r.category} ${r.author}`
            .toLowerCase()
            .includes(q)),
    );
  }, [rows, search, catFilter]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleTitleChange = (val) => {
    setForm((f) => ({
      ...f,
      title: val,
      slug: !f.id && !f.slugTouched ? slugify(val) : f.slug,
    }));
  };

  const handleContentChange = (val) => {
    setForm((f) => ({
      ...f,
      content: val,
      read_time: estimateReadTime(val),
    }));
  };

  const uploadCover = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return setError("Ukuran gambar sampul maksimal 5 MB.");
    }
    setUploading(true);
    setError("");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: err } = await supabase.storage
      .from("blog-covers")
      .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (err) {
      setUploading(false);
      return setError("Upload gagal: " + err.message);
    }
    const { data } = supabase.storage.from("blog-covers").getPublicUrl(path);
    set("cover", data.publicUrl);
    setUploading(false);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const finalSlug = slugify(form.slug || form.title);
    if (!finalSlug) {
      setSaving(false);
      return setError("Slug artikel tidak boleh kosong.");
    }
    if (!stripHtml(form.content) && !/<(img|iframe)\b/i.test(form.content || "")) {
      setSaving(false);
      return setError("Isi artikel tidak boleh kosong.");
    }

    const payload = {
      title: form.title.trim(),
      slug: finalSlug,
      excerpt: form.excerpt.trim(),
      content: form.content.trim(),
      category: form.category.trim() || "Tips & Strategi",
      author: form.author.trim() || "Coach Dziths",
      cover: form.cover.trim(),
      read_time: Math.max(1, Number(form.read_time) || 1),
      is_published: form.is_published,
    };

    const { error: err } = form.id
      ? await supabase.from("blogs").update(payload).eq("id", form.id)
      : await supabase.from("blogs").insert(payload);

    setSaving(false);
    if (err) {
      if (err.code === "23505") {
        return setError("Slug artikel sudah digunakan. Gunakan judul/slug lain.");
      }
      return setError(err.message);
    }
    setForm(null);
    load(false);
  };

  const togglePublish = async (row) => {
    setError("");
    const next = !row.is_published;
    const patch = {
      is_published: next,
      ...(next ? { published_at: new Date().toISOString() } : {}),
    };
    const { error: err } = await supabase
      .from("blogs")
      .update(patch)
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("blogs")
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
        eyebrow="Editorial & Konten Catur"
        icon={Newspaper}
        title="Kelola Blog"
        subtitle={`${stats.published} artikel tayang dari total ${stats.total} artikel (${stats.draft} draft).`}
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
              onClick={() => setForm({ ...EMPTY })}
              className={`${RB_PRIMARY_BTN} h-9`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tulis Artikel</span>
            </button>
          </>
        }
      />

      {/* 3-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Total Artikel</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Published</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.published} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Draft</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={stats.draft} duration={0.7} />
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
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={RB_SEG_ITEM(catFilter === c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, slug, penulis…"
              className={RB_SEARCH_INPUT}
            />
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Artikel</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Penulis</th>
                  <th className="px-4 py-3 font-medium">Waktu Baca</th>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={7} rows={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-sm text-neutral-500"
                    >
                      Belum ada artikel blog yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr
                      key={r.id}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex max-w-md items-center gap-3">
                          {r.cover ? (
                            <img
                              src={r.cover}
                              alt=""
                              loading="lazy"
                              className="h-10 w-14 shrink-0 rounded-lg border border-white/[0.08] bg-[#16161d] object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#16161d]">
                              <ImageOff className="h-4 w-4 text-neutral-500" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="line-clamp-1 font-medium text-[#fafafa]">
                              {r.title}
                            </div>
                            <div className="truncate font-mono text-[11px] text-neutral-500">
                              /{r.slug}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-neutral-300">
                          {r.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-300">
                        {r.author}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-neutral-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#B19EEF]" />
                          {r.read_time} mnt
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-neutral-400">
                        {fmtDate(r.published_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            r.is_published
                              ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                              : "border border-white/[0.1] bg-white/[0.04] text-neutral-400"
                          }`}
                        >
                          {r.is_published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            title={r.is_published ? "Jadikan Draft" : "Terbitkan"}
                            onClick={() => togglePublish(r)}
                            className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                          >
                            {r.is_published ? (
                              <Eye className="h-3.5 w-3.5 text-emerald-300" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-neutral-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => setForm({ ...r, slugTouched: true })}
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <RbConfirmModal
        open={!!deleteTarget}
        title="Hapus Artikel Blog?"
        message={
          deleteTarget
            ? `Artikel "${deleteTarget.title}" akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <RbDrawer
          wide
          title={form.id ? "Edit Artikel" : "Tulis Artikel Baru"}
          subtitle={
            form.id
              ? `ID #${form.id} • /${form.slug}`
              : "Buat konten artikel catur"
          }
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
          disabled={uploading}
          submitLabel={form.is_published ? "Simpan & Terbitkan" : "Simpan Draft"}
        >
          <RbSection title="Gambar Sampul (Cover)">
            <div className="space-y-3">
              {form.cover && (
                <div className="relative aspect-video overflow-hidden rounded-xl border border-white/[0.1] bg-[#0a0a0e]">
                  <img
                    src={form.cover}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => uploadCover(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="flex h-full w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.18] bg-[#0a0a0e] px-4 py-2.5 text-sm font-medium text-neutral-300 transition hover:border-[#B19EEF]/60 hover:bg-[#B19EEF]/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#B19EEF]" />
                    ) : (
                      <Upload className="h-4 w-4 text-[#B19EEF]" />
                    )}
                    {uploading ? "Mengunggah..." : "Upload Cover (maks 5 MB)"}
                  </button>
                </div>
                <input
                  className={RB_INPUT}
                  placeholder="Atau tempel URL gambar..."
                  value={form.cover}
                  onChange={(e) => set("cover", e.target.value)}
                />
              </div>
            </div>
          </RbSection>

          <RbSection title="Informasi Artikel">
            <RbField label="Judul Artikel" required>
              <input
                required
                className={RB_INPUT}
                placeholder="mis. 5 Prinsip Dasar Pembukaan Catur"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </RbField>
            <RbField label="Slug URL" required hint="/blog/slug-artikel">
              <input
                required
                className={`${RB_INPUT} font-mono text-xs`}
                value={form.slug}
                onChange={(e) => {
                  setForm((f) => ({
                    ...f,
                    slug: slugify(e.target.value),
                    slugTouched: true,
                  }));
                }}
              />
            </RbField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <RbField label="Kategori" required>
                <input
                  required
                  list="blog-cats"
                  className={RB_INPUT}
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                />
                <datalist id="blog-cats">
                  {categories
                    .filter((c) => c !== "All")
                    .map((c) => (
                      <option key={c} value={c} />
                    ))}
                </datalist>
              </RbField>
              <RbField label="Penulis">
                <input
                  className={RB_INPUT}
                  value={form.author}
                  onChange={(e) => set("author", e.target.value)}
                />
              </RbField>
              <RbField label="Waktu Baca (menit)">
                <input
                  type="number"
                  min="1"
                  className={RB_INPUT}
                  value={form.read_time}
                  onChange={(e) => set("read_time", e.target.value)}
                />
              </RbField>
            </div>
          </RbSection>

          <RbSection title="Isi Konten">
            <RbField
              label="Ringkasan Singkat (Excerpt)"
              required
              hint="Tampil di kartu daftar blog"
            >
              <textarea
                required
                rows={3}
                className={`${RB_INPUT} leading-relaxed`}
                placeholder="1–2 kalimat ringkasan yang menarik pembaca..."
                value={form.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
              />
            </RbField>
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-neutral-300">
                  Isi Artikel Lengkap <span className="text-[#B19EEF]">*</span>
                </span>
                <span className="font-mono text-[11px] text-neutral-500">
                  H1/H2/H3, Bold, Italic, Underline, Gambar, Video YT & TikTok
                </span>
              </div>
              <RichTextEditor
                key={form.id || "new"}
                value={form.content}
                onChange={handleContentChange}
                onUploadStateChange={setUploading}
              />
            </div>
          </RbSection>

          <RbSection title="Publikasi">
            <RbToggle
              checked={form.is_published}
              onChange={(v) => set("is_published", v)}
              label="Terbitkan Artikel (Published)"
              description="Matikan untuk menyimpan sebagai Draft terlebih dahulu"
            />
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminBlogs;
