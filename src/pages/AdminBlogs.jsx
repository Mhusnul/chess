import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Search,
  Upload,
  ImageOff,
  Loader2,
  Clock,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import {
  Drawer,
  Field,
  Section,
  Toggle,
  TableSkeleton,
  ConfirmModal,
  inputCls,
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
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("blogs")
      .select("*")
      .order("published_at", { ascending: false })
      .order("id", { ascending: false });
    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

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
    load();
  };

  const togglePublish = async (row) => {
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
    load();
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Kelola Blog</h1>
          <p className="text-sm text-neutral-500">
            {rows.length} artikel ({rows.filter((r) => r.is_published).length} tayang)
          </p>
        </div>
        <button
          onClick={() => setForm({ ...EMPTY })}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 text-white font-semibold rounded-full px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Tulis Artikel
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, slug, atau kategori..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`text-sm rounded-full px-4 py-2 ${
                catFilter === c
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-600 hover:bg-neutral-200"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2">
          {error}
        </div>
      )}

      <div className="overflow-x-auto bg-white rounded-3xl shadow-sm p-3">
        <table className="w-full text-sm">
          <thead className="text-left text-neutral-500 bg-neutral-50">
            <tr>
              <th className="p-3 rounded-l-xl font-medium">Artikel</th>
              <th className="p-3 font-medium">Kategori</th>
              <th className="p-3 font-medium">Penulis</th>
              <th className="p-3 font-medium">Waktu Baca</th>
              <th className="p-3 font-medium">Tanggal</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton cols={7} rows={5} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-neutral-500">
                  Belum ada artikel blog.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                >
                  <td className="p-3">
                    <div className="flex items-center gap-3 max-w-md">
                      {r.cover ? (
                        <img
                          src={r.cover}
                          alt=""
                          loading="lazy"
                          className="w-14 h-10 object-cover rounded-lg bg-neutral-100 shrink-0"
                        />
                      ) : (
                        <span className="w-14 h-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                          <ImageOff className="w-4 h-4 text-neutral-400" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold line-clamp-1">{r.title}</div>
                        <div className="text-xs text-neutral-400 font-mono truncate">
                          /{r.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="px-2.5 py-1 rounded-full text-xs bg-neutral-100 text-neutral-700">
                      {r.category}
                    </span>
                  </td>
                  <td className="p-3 text-neutral-500">{r.author}</td>
                  <td className="p-3 text-neutral-500">
                    <span className="inline-flex items-center gap-1 text-xs">
                      <Clock className="w-3.5 h-3.5" /> {r.read_time} mnt
                    </span>
                  </td>
                  <td className="p-3 text-neutral-500 text-xs">
                    {fmtDate(r.published_at)}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs ${
                        r.is_published
                          ? "bg-green-100 text-green-700"
                          : "bg-neutral-100 text-neutral-500"
                      }`}
                    >
                      {r.is_published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button
                        title={r.is_published ? "Jadikan Draft" : "Terbitkan"}
                        onClick={() => togglePublish(r)}
                        className="p-2 rounded-lg hover:bg-neutral-100"
                      >
                        {r.is_published ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        title="Edit"
                        onClick={() => setForm({ ...r, slugTouched: true })}
                        className="p-2 rounded-lg hover:bg-neutral-100"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        title="Hapus"
                        onClick={() => setDeleteTarget(r)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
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
        <Drawer
          wide
          title={form.id ? "Edit Artikel" : "Tulis Artikel Baru"}
          subtitle={
            form.id ? `ID #${form.id} • /${form.slug}` : "Buat konten artikel catur"
          }
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
          disabled={uploading}
          submitLabel={form.is_published ? "Simpan & Terbitkan" : "Simpan Draft"}
        >
          <Section title="Gambar Sampul (Cover)">
            <div className="space-y-3">
              {form.cover && (
                <div className="relative rounded-2xl overflow-hidden border border-neutral-200 aspect-video bg-neutral-100">
                  <img
                    src={form.cover}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-neutral-300 hover:border-[#F4622A] hover:bg-[#F4622A]/5 rounded-xl py-2.5 px-4 text-sm font-medium text-neutral-700 transition disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#F4622A]" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploading ? "Mengunggah..." : "Upload Cover (maks 5 MB)"}
                  </button>
                </div>
                <input
                  className={inputCls}
                  placeholder="Atau tempel URL gambar..."
                  value={form.cover}
                  onChange={(e) => set("cover", e.target.value)}
                />
              </div>
            </div>
          </Section>

          <Section title="Informasi Artikel">
            <Field label="Judul Artikel" required>
              <input
                required
                className={inputCls}
                placeholder="mis. 5 Prinsip Dasar Pembukaan Catur"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </Field>
            <Field label="Slug URL" required hint="/blog/slug-artikel">
              <input
                required
                className={`${inputCls} font-mono text-xs`}
                value={form.slug}
                onChange={(e) => {
                  setForm((f) => ({
                    ...f,
                    slug: slugify(e.target.value),
                    slugTouched: true,
                  }));
                }}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Kategori" required>
                <input
                  required
                  list="blog-cats"
                  className={inputCls}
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
              </Field>
              <Field label="Penulis">
                <input
                  className={inputCls}
                  value={form.author}
                  onChange={(e) => set("author", e.target.value)}
                />
              </Field>
              <Field label="Waktu Baca (menit)">
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={form.read_time}
                  onChange={(e) => set("read_time", e.target.value)}
                />
              </Field>
            </div>
          </Section>

          <Section title="Isi Konten">
            <Field
              label="Ringkasan Singkat (Excerpt)"
              required
              hint="Tampil di kartu daftar blog"
            >
              <textarea
                required
                rows={3}
                className={`${inputCls} leading-relaxed`}
                placeholder="1–2 kalimat ringkasan yang menarik pembaca..."
                value={form.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
              />
            </Field>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-neutral-800">
                  Isi Artikel Lengkap <span className="text-[#F4622A]">*</span>
                </span>
                <span className="text-xs text-neutral-400">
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
          </Section>

          <Section title="Publikasi">
            <Toggle
              checked={form.is_published}
              onChange={(v) => set("is_published", v)}
              label="Terbitkan Artikel (Published)"
              description="Matikan untuk menyimpan sebagai Draft terlebih dahulu"
            />
          </Section>
        </Drawer>
      )}
    </AdminLayout>
  );
};

export default AdminBlogs;
