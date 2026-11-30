import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, Search } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import { Drawer, Field, Section, Toggle, TableSkeleton, ConfirmModal, inputCls } from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import { formatRupiah, CLASS_TYPES } from "../hooks/useCourseDataFixed";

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
  syarat: "",
  is_active: true,
  sort_order: 0,
};



const AdminCourses = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null); // null = modal tertutup
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("courses")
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.title} ${r.category}`.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const { id, created_at, updated_at, ...payload } = form;
    payload.price = Number(payload.price) || 0;
    payload.sort_order = Number(payload.sort_order) || 0;

    const { error: err } = id
      ? await supabase.from("courses").update(payload).eq("id", id)
      : await supabase.from("courses").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load();
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase.from("courses").delete().eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    load();
  };

  const toggleActive = async (row) => {
    const { error: err } = await supabase
      .from("courses")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)));
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Kelola Kelas</h1>
          <p className="text-sm text-neutral-500">{rows.length} kelas terdaftar</p>
        </div>
        <button
          onClick={() => setForm({ ...EMPTY, sort_order: rows.length + 1 })}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 text-white font-semibold rounded-full px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Tambah Kelas
        </button>
      </div>

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul / kategori..."
          className={`${inputCls} pl-9`}
        />
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2">
          {error}
        </div>
      )}

      <div className="overflow-x-auto bg-white rounded-3xl shadow-sm p-3">
        <table className="w-full text-sm">
          <thead className="text-left text-neutral-500 bg-neutral-50">
            <tr>
              <th className="p-3 rounded-l-xl font-medium">#</th>
              <th className="p-3">Kelas</th>
              <th className="p-3">Kategori</th>
              <th className="p-3">Durasi</th>
              <th className="p-3">Harga</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton cols={7} rows={6} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-neutral-500">
                  Tidak ada kelas.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <td className="p-3 text-neutral-400">{r.sort_order}</td>
                  <td className="p-3 font-semibold capitalize">{r.title}</td>
                  <td className="p-3 text-neutral-500">{r.category}</td>
                  <td className="p-3 text-neutral-500">
                    {r.pertemuan} • {r.jam_pelatihan}
                  </td>
                  <td className="p-3 font-semibold text-[#F4622A]">{formatRupiah(r.price)}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        r.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-neutral-100 text-neutral-500"
                      }`}
                    >
                      {r.is_active ? "Aktif" : "Disembunyikan"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button
                        title={r.is_active ? "Sembunyikan" : "Tampilkan"}
                        onClick={() => toggleActive(r)}
                        className="p-2 rounded-lg hover:bg-neutral-100"
                      >
                        {r.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        title="Edit"
                        onClick={() => setForm(r)}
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
        <Drawer
          title={form.id ? "Edit Kelas" : "Tambah Kelas"}
          subtitle={form.id ? `ID #${form.id}` : "Isi detail paket kelas baru"}
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
        >
          <Section title="Informasi Utama">
            <Field label="Nama Kelas" required>
              <input required className={inputCls} placeholder="mis. pawn class" value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tipe Kelas" required hint="Kartu di halaman Kelas">
                <select required className={inputCls} value={form.class_type} onChange={(e) => set("class_type", e.target.value)}>
                  {CLASS_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Kategori" required hint="Label di kartu">
                <input required className={inputCls} placeholder="beginner player" value={form.category} onChange={(e) => set("category", e.target.value)} />
              </Field>
            </div>
          </Section>

          <Section title="Harga & Jadwal">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Harga (Rp)" required hint={formatRupiah(Number(form.price) || 0)}>
                <input required type="number" min="0" step="1000" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} />
              </Field>
              <Field label="Urutan tampil" hint="Kecil tampil duluan">
                <input type="number" className={inputCls} value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
              </Field>
              <Field label="Pertemuan">
                <input className={inputCls} placeholder="1x pertemuan" value={form.pertemuan} onChange={(e) => set("pertemuan", e.target.value)} />
              </Field>
              <Field label="Durasi per sesi">
                <input className={inputCls} placeholder="60 menit" value={form.jam_pelatihan} onChange={(e) => set("jam_pelatihan", e.target.value)} />
              </Field>
            </div>
            <Field label="Lokasi / Platform">
              <input className={inputCls} placeholder="Online via Zoom & Gmeet" value={form.keterangan} onChange={(e) => set("keterangan", e.target.value)} />
            </Field>
          </Section>

          <Section title="Konten">
            <Field label="Materi" hint="Satu baris per poin">
              <textarea rows={7} className={`${inputCls} leading-relaxed`} placeholder={"1. Chess Strategy\n2. Opening Course"} value={form.materi} onChange={(e) => set("materi", e.target.value)} />
            </Field>
            <Field label="Promo">
              <input className={inputCls} placeholder="Free 1x pertemuan untuk pembelian pertama" value={form.promo} onChange={(e) => set("promo", e.target.value)} />
            </Field>
            <Field label="Syarat">
              <input className={inputCls} value={form.syarat} onChange={(e) => set("syarat", e.target.value)} />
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

export default AdminCourses;
