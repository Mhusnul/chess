import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, Search, Medal } from "lucide-react";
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

const MEDAL_OPTIONS = [
  { value: "gold", label: "Medali Emas / Juara 1", badge: "bg-amber-100 text-amber-800" },
  { value: "silver", label: "Medali Perak / Juara 2", badge: "bg-neutral-200 text-neutral-700" },
  { value: "bronze", label: "Medali Perunggu / Juara 3", badge: "bg-orange-100 text-orange-800" },
  { value: "trophy", label: "Trofi / Penghargaan", badge: "bg-yellow-100 text-yellow-800" },
];

const EMPTY = {
  title: "",
  description: "",
  year: new Date().getFullYear(),
  medal: "gold",
  is_active: true,
  sort_order: 0,
};

const AdminAchievements = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("achievements")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.title} ${r.description} ${r.year}`.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      year: Number(form.year) || new Date().getFullYear(),
      medal: form.medal,
      is_active: form.is_active,
      sort_order: Number(form.sort_order) || 0,
    };

    const { error: err } = form.id
      ? await supabase.from("achievements").update(payload).eq("id", form.id)
      : await supabase.from("achievements").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load();
  };

  const toggleActive = async (row) => {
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
    load();
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Kelola Prestasi</h1>
          <p className="text-sm text-neutral-500">
            {rows.length} prestasi kejuaraan terdaftar
          </p>
        </div>
        <button
          onClick={() => setForm({ ...EMPTY, sort_order: rows.length + 1 })}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 text-white font-semibold rounded-full px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Tambah Prestasi
        </button>
      </div>

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama kejuaraan atau tahun..."
          className={`${inputCls} pl-9`}
        />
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
              <th className="p-3 rounded-l-xl font-medium">#</th>
              <th className="p-3 font-medium">Gelar / Kejuaraan</th>
              <th className="p-3 font-medium">Medali</th>
              <th className="p-3 font-medium">Tahun</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton cols={6} rows={6} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-neutral-500">
                  Belum ada data prestasi.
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
                    className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                  >
                    <td className="p-3 text-neutral-400">{r.sort_order}</td>
                    <td className="p-3 max-w-md">
                      <div className="font-semibold">{r.title}</div>
                      <div className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                        {r.description}
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${m.badge}`}
                      >
                        <Medal className="w-3.5 h-3.5" />
                        {m.label.split(" /")[0]}
                      </span>
                    </td>
                    <td className="p-3 text-neutral-500 font-medium">{r.year}</td>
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
                          {r.is_active ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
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
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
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
        <Drawer
          title={form.id ? "Edit Prestasi" : "Tambah Prestasi"}
          subtitle={
            form.id ? `ID #${form.id}` : "Tambahkan gelar / medali kejuaraan"
          }
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
        >
          <Section title="Detail Kejuaraan">
            <Field label="Judul Gelar / Kejuaraan" required>
              <input
                required
                className={inputCls}
                placeholder="mis. Medali Emas Catur Cepat Beregu Putra PON 2024"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Kategori Medali">
                <select
                  className={inputCls}
                  value={form.medal}
                  onChange={(e) => set("medal", e.target.value)}
                >
                  {MEDAL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tahun">
                <input
                  type="number"
                  className={inputCls}
                  value={form.year}
                  onChange={(e) => set("year", e.target.value)}
                />
              </Field>
              <Field label="Urutan tampil">
                <input
                  type="number"
                  className={inputCls}
                  value={form.sort_order}
                  onChange={(e) => set("sort_order", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Deskripsi Singkat" required>
              <textarea
                required
                rows={4}
                className={`${inputCls} leading-relaxed`}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
          </Section>

          <Section title="Visibilitas">
            <Toggle
              checked={form.is_active}
              onChange={(v) => set("is_active", v)}
              label="Tampilkan di halaman Home"
              description="Matikan untuk menyembunyikan kartu prestasi ini sementara"
            />
          </Section>
        </Drawer>
      )}
    </AdminLayout>
  );
};

export default AdminAchievements;
