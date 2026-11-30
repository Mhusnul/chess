import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Eye, EyeOff, Search, Upload, ImageOff } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import { Drawer, Field, Section, Toggle, TableSkeleton, ConfirmModal, inputCls } from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import { formatRupiah } from "../hooks/useCourseDataFixed";

const EMPTY = {
  title: "",
  deskripsi: "",
  bahasa: "Indonesia",
  price: 0,
  category: "Opening",
  cover: "",
  is_active: true,
  sort_order: 0,
};



const PAGE = 15;

const AdminBooks = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("books")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (err) setError(err.message);
    else setRows(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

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

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadCover = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("Ukuran cover maksimal 5 MB.");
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
    load();
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase.from("books").delete().eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    load();
  };

  const toggleActive = async (row) => {
    const { error: err } = await supabase
      .from("books")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)));
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Kelola Buku</h1>
          <p className="text-sm text-neutral-500">{rows.length} buku terdaftar</p>
        </div>
        <button
          onClick={() => setForm({ ...EMPTY, sort_order: rows.length + 1 })}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 text-white font-semibold rounded-full px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Tambah Buku
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul / kategori / bahasa..."
            className={`${inputCls} pl-9 bg-white`}
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`text-sm rounded-full px-4 py-2 ${
                catFilter === c ? "bg-neutral-900 text-white" : "bg-white text-neutral-600 hover:bg-neutral-200"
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
              <th className="p-3 rounded-l-xl font-medium">Buku</th>
              <th className="p-3 font-medium">Kategori</th>
              <th className="p-3 font-medium">Bahasa</th>
              <th className="p-3 font-medium">Harga</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton cols={6} rows={6} />
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-neutral-500">
                  Tidak ada buku.
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr key={r.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <td className="p-3">
                    <div className="flex items-center gap-3 max-w-md">
                      {r.cover ? (
                        <img src={r.cover} alt="" loading="lazy" className="w-10 h-14 object-cover rounded-md bg-neutral-100 shrink-0" />
                      ) : (
                        <span className="w-10 h-14 rounded-md bg-neutral-100 flex items-center justify-center shrink-0">
                          <ImageOff className="w-4 h-4 text-neutral-400" />
                        </span>
                      )}
                      <span className="font-semibold line-clamp-2">{r.title}</span>
                    </div>
                  </td>
                  <td className="p-3 text-neutral-500">{r.category}</td>
                  <td className="p-3 text-neutral-500">{r.bahasa}</td>
                  <td className="p-3 font-semibold text-[#F4622A]">{formatRupiah(r.price)}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        r.is_active ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-500"
                      }`}
                    >
                      {r.is_active ? "Aktif" : "Disembunyikan"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button title={r.is_active ? "Sembunyikan" : "Tampilkan"} onClick={() => toggleActive(r)} className="p-2 rounded-lg hover:bg-neutral-100">
                        {r.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button title="Edit" onClick={() => setForm(r)} className="p-2 rounded-lg hover:bg-neutral-100">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button title="Hapus" onClick={() => setDeleteTarget(r)} className="p-2 rounded-lg hover:bg-red-50 text-red-500">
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

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4 text-sm">
          <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="px-4 py-2 rounded-full bg-white disabled:opacity-40">
            Sebelumnya
          </button>
          <span className="text-neutral-500">
            {page} / {pages}
          </span>
          <button disabled={page === pages} onClick={() => setPage((p) => p + 1)} className="px-4 py-2 rounded-full bg-white disabled:opacity-40">
            Berikutnya
          </button>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Hapus Buku?"
        message={deleteTarget ? `Buku "${deleteTarget.title}" akan dihapus permanen dari katalog.` : ""}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <Drawer
          title={form.id ? "Edit Buku" : "Tambah Buku"}
          subtitle={form.id ? `ID #${form.id}` : "Isi detail buku baru"}
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
          disabled={uploading}
        >
          <Section title="Cover">
            <div className="flex gap-4 items-start">
              <div className="w-28 aspect-[3/4] shrink-0 rounded-2xl bg-white border border-neutral-200 overflow-hidden flex items-center justify-center">
                {form.cover ? (
                  <img src={form.cover} alt="" className="w-full h-full object-cover" />
                ) : (
                  <ImageOff className="w-6 h-6 text-neutral-300" />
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
                  className="w-full flex flex-col items-center justify-center gap-1 border-2 border-dashed border-neutral-300 hover:border-[#F4622A] hover:bg-[#F4622A]/5 rounded-2xl py-5 text-sm text-neutral-600 transition disabled:opacity-60"
                >
                  {uploading ? <Loader2 className="w-5 h-5 animate-spin text-[#F4622A]" /> : <Upload className="w-5 h-5" />}
                  <span className="font-medium">{uploading ? "Mengunggah..." : "Upload gambar"}</span>
                  <span className="text-xs text-neutral-400">JPG, PNG, WebP • maks 5 MB</span>
                </button>
                <Field label="atau tempel URL gambar">
                  <input className={inputCls} placeholder="https://..." value={form.cover} onChange={(e) => set("cover", e.target.value)} />
                </Field>
              </div>
            </div>
          </Section>

          <Section title="Informasi Buku">
            <Field label="Judul" required>
              <input required className={inputCls} value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Kategori" required hint="Opening / Middlegame / Endgame">
                <input required list="book-cats" className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)} />
                <datalist id="book-cats">
                  {categories.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Bahasa">
                <input className={inputCls} value={form.bahasa} onChange={(e) => set("bahasa", e.target.value)} />
              </Field>
              <Field label="Harga (Rp)" required hint={formatRupiah(Number(form.price) || 0)}>
                <input required type="number" min="0" step="1000" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} />
              </Field>
              <Field label="Urutan tampil" hint="Kecil tampil duluan">
                <input type="number" className={inputCls} value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
              </Field>
            </div>
            <Field label="Deskripsi">
              <textarea rows={6} className={`${inputCls} leading-relaxed`} value={form.deskripsi} onChange={(e) => set("deskripsi", e.target.value)} />
            </Field>
          </Section>

          <Section title="Visibilitas">
            <Toggle
              checked={form.is_active}
              onChange={(v) => set("is_active", v)}
              label="Tampilkan di website"
              description="Matikan untuk menyimpan sebagai draft"
            />
          </Section>
        </Drawer>
      )}
    </AdminLayout>
  );
};

export default AdminBooks;
