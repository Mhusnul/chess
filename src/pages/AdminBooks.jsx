import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  ImageOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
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
  RB_PANEL_FOOT,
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
import { formatRupiah } from "../hooks/useCourseDataFixed";

const EMPTY = {
  title: "",
  deskripsi: "",
  bahasa: "Indonesia",
  price: 0,
  category: "Opening",
  cover: "",
  ebook_file_path: "",
  ebook_file_name: "",
  is_active: true,
  sort_order: 0,
};

const PAGE = 15;

const AdminBooks = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);
  const pdfRef = useRef(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: err } = await supabase
      .from("books")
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
      withPdf: rows.filter((r) => Boolean(r.ebook_file_path)).length,
      hidden: rows.filter((r) => !r.is_active).length,
    }),
    [rows],
  );

  const categories = useMemo(
    () => ["All", ...new Set(rows.map((r) => r.category).filter(Boolean))],
    [rows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (catFilter === "All" || r.category === catFilter) &&
        (!q || `${r.title} ${r.category} ${r.bahasa}`.toLowerCase().includes(q)),
    );
  }, [rows, search, catFilter]);

  useEffect(() => setPage(1), [search, catFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const visible = filtered.slice((page - 1) * PAGE, page * PAGE);
  const rangeStart = filtered.length === 0 ? 0 : (page - 1) * PAGE + 1;
  const rangeEnd = Math.min(page * PAGE, filtered.length);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadCover = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return setError("Ukuran cover maksimal 5 MB.");
    }
    setUploading(true);
    setError("");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: err } = await supabase.storage
      .from("book-covers")
      .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (err) {
      setUploading(false);
      return setError("Upload gagal: " + err.message);
    }
    const { data } = supabase.storage.from("book-covers").getPublicUrl(path);
    set("cover", data.publicUrl);
    setUploading(false);
  };

  const uploadPdf = async (file) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) return setError("File e-book harus berformat PDF (.pdf).");
    if (file.size > 50 * 1024 * 1024) {
      return setError("Ukuran file PDF maksimal 50 MB.");
    }
    setUploadingPdf(true);
    setError("");
    const path = `catalog/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;
    const { error: err } = await supabase.storage
      .from("ebook-files")
      .upload(path, file, {
        contentType: "application/pdf",
        cacheControl: "3600",
      });
    setUploadingPdf(false);
    if (err) return setError("Upload PDF gagal: " + err.message);
    setForm((f) => ({
      ...f,
      ebook_file_path: path,
      ebook_file_name: file.name,
    }));
  };

  const previewPdf = async (path) => {
    if (!path) return;
    const { data, error: err } = await supabase.storage
      .from("ebook-files")
      .createSignedUrl(path, 3600);
    if (err || !data?.signedUrl) {
      return setError(
        "Gagal membuka PDF: " + (err?.message || "URL tidak ditemukan"),
      );
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const { id, created_at, updated_at, ...payload } = form;
    payload.price = Number(payload.price) || 0;
    payload.sort_order = Number(payload.sort_order) || 0;

    const { error: err } = id
      ? await supabase.from("books").update(payload).eq("id", id)
      : await supabase.from("books").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load(false);
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("books")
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
      .from("books")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)),
    );
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Katalog & File E-Book"
        icon={BookOpen}
        title="Kelola Buku"
        subtitle={`${stats.total} judul buku terdaftar • ${stats.withPdf} sudah memiliki file PDF default.`}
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
              <span>Tambah Buku</span>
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
            <span className="text-xs text-neutral-400">Total Buku</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Aktif di Katalog</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.active} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Siap PDF Default</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={stats.withPdf} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Disembunyikan</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={stats.hidden} duration={0.7} />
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
              placeholder="Cari judul, kategori, bahasa…"
              className={RB_SEARCH_INPUT}
            />
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Buku</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Bahasa</th>
                  <th className="px-4 py-3 font-medium">Harga</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={6} rows={6} />
                ) : visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-sm text-neutral-500"
                    >
                      Tidak ada buku yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  visible.map((r) => (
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
                              className="h-14 w-10 shrink-0 rounded-md border border-white/[0.08] bg-[#16161d] object-cover"
                            />
                          ) : (
                            <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#16161d]">
                              <ImageOff className="h-4 w-4 text-neutral-500" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <span className="line-clamp-2 font-medium text-[#fafafa]">
                              {r.title}
                            </span>
                            {r.ebook_file_path && (
                              <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                                <FileText className="h-2.5 w-2.5" /> PDF
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-neutral-300">
                          {r.category || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-400">
                        {r.bahasa || "-"}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#fafafa]">
                        {formatRupiah(r.price)}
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className={RB_PANEL_FOOT}>
          <span className="font-mono text-[11px] text-neutral-400">
            Menampilkan {rangeStart}–{rangeEnd} dari {filtered.length} buku
          </span>
          {pages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className={`${RB_SECONDARY_BTN} h-8 px-3`}
              >
                Sebelumnya
              </button>
              <span className="font-mono text-xs text-neutral-400">
                {page} / {pages}
              </span>
              <button
                type="button"
                disabled={page === pages}
                onClick={() => setPage((p) => p + 1)}
                className={`${RB_SECONDARY_BTN} h-8 px-3`}
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      </div>

      <RbConfirmModal
        open={!!deleteTarget}
        title="Hapus Buku?"
        message={
          deleteTarget
            ? `Buku "${deleteTarget.title}" akan dihapus permanen dari katalog.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <RbDrawer
          title={form.id ? "Edit Buku" : "Tambah Buku"}
          subtitle={form.id ? `ID #${form.id}` : "Isi detail buku baru"}
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
          disabled={uploading || uploadingPdf}
        >
          <RbSection title="Cover">
            <div className="flex items-start gap-4">
              <div className="flex aspect-[3/4] w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-[#0a0a0e]">
                {form.cover ? (
                  <img
                    src={form.cover}
                    alt=""
                    className="h-full w-full object-cover"
                  />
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
                  onChange={(e) => uploadCover(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/[0.18] bg-[#0a0a0e] py-5 text-sm text-neutral-300 transition hover:border-[#B19EEF]/60 hover:bg-[#B19EEF]/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#B19EEF]" />
                  ) : (
                    <Upload className="h-5 w-5 text-[#B19EEF]" />
                  )}
                  <span className="font-medium">
                    {uploading ? "Mengunggah..." : "Upload gambar"}
                  </span>
                  <span className="text-xs text-neutral-500">
                    JPG, PNG, WebP • maks 5 MB
                  </span>
                </button>
                <RbField label="atau tempel URL gambar">
                  <input
                    className={RB_INPUT}
                    placeholder="https://..."
                    value={form.cover}
                    onChange={(e) => set("cover", e.target.value)}
                  />
                </RbField>
              </div>
            </div>
          </RbSection>

          <RbSection title="File E-Book (PDF Default)">
            <input
              ref={pdfRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) uploadPdf(file);
              }}
            />

            {form.ebook_file_path ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] px-4 py-3 text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-emerald-300" />
                  <span className="truncate font-medium text-[#fafafa]">
                    {form.ebook_file_name || "ebook.pdf"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => previewPdf(form.ebook_file_path)}
                    className={`${RB_SECONDARY_BTN} h-8 px-2.5`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Pratinjau
                  </button>
                  <button
                    type="button"
                    onClick={() => pdfRef.current?.click()}
                    disabled={uploadingPdf}
                    className={`${RB_SECONDARY_BTN} h-8 px-2.5`}
                  >
                    Ganti PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        ebook_file_path: "",
                        ebook_file_name: "",
                      }))
                    }
                    className={`${RB_DANGER_BTN} h-8 w-8 px-0`}
                    title="Hapus PDF default"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingPdf}
                onClick={() => pdfRef.current?.click()}
                className="flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/[0.18] bg-[#0a0a0e] px-4 py-5 text-sm text-neutral-300 transition hover:border-[#B19EEF]/60 hover:bg-[#B19EEF]/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploadingPdf ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#B19EEF]" />
                ) : (
                  <Upload className="h-5 w-5 text-[#B19EEF]" />
                )}
                <span className="font-medium">
                  {uploadingPdf
                    ? "Mengunggah PDF..."
                    : "Upload PDF Default Buku"}
                </span>
                <span className="text-center text-xs text-neutral-500">
                  PDF • maks 50 MB (otomatis tersedia untuk pembeli
                  terverifikasi, bisa dioverride per pesanan)
                </span>
              </button>
            )}
          </RbSection>

          <RbSection title="Informasi Buku">
            <RbField label="Judul" required>
              <input
                required
                className={RB_INPUT}
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </RbField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField
                label="Kategori"
                required
                hint="Opening / Middlegame / Endgame"
              >
                <input
                  required
                  list="book-cats"
                  className={RB_INPUT}
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                />
                <datalist id="book-cats">
                  {categories
                    .filter((c) => c !== "All")
                    .map((c) => (
                      <option key={c} value={c} />
                    ))}
                </datalist>
              </RbField>
              <RbField label="Bahasa">
                <input
                  className={RB_INPUT}
                  value={form.bahasa}
                  onChange={(e) => set("bahasa", e.target.value)}
                />
              </RbField>
              <RbField
                label="Harga (Rp)"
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
            </div>
            <RbField label="Deskripsi">
              <textarea
                rows={6}
                className={`${RB_INPUT} leading-relaxed`}
                value={form.deskripsi}
                onChange={(e) => set("deskripsi", e.target.value)}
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
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminBooks;
