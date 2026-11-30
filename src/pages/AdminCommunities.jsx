import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, ExternalLink } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import { Drawer, Field, Section, Toggle, TableSkeleton, ConfirmModal, inputCls } from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import { COMMUNITY_ICONS } from "./Community";

const ICON_OPTIONS = [
  { value: "crown", label: "Mahkota (Chess Club)" },
  { value: "message", label: "Chat (WhatsApp / Discord)" },
  { value: "newspaper", label: "Koran (Berita / Info)" },
  { value: "users", label: "Grup / Member" },
  { value: "globe", label: "Website / Global" },
];

const EMPTY = {
  title: "",
  description: "",
  icon: "crown",
  link: "",
  status: "Active",
  members: "100+ Members",
  featuresText: "",
  is_active: true,
  sort_order: 0,
};

const AdminCommunities = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("communities")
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

  const openEdit = (row) => {
    setForm({
      ...row,
      featuresText: Array.isArray(row.features) ? row.features.join("\n") : "",
    });
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const features = (form.featuresText || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      icon: form.icon,
      link: form.link.trim() || "#",
      status: form.status,
      members: form.members.trim(),
      features,
      is_active: form.is_active,
      sort_order: Number(form.sort_order) || 0,
    };

    const { error: err } = form.id
      ? await supabase.from("communities").update(payload).eq("id", form.id)
      : await supabase.from("communities").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load();
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase.from("communities").delete().eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    load();
  };

  const toggleActive = async (row) => {
    const { error: err } = await supabase
      .from("communities")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)),
    );
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Kelola Komunitas</h1>
          <p className="text-sm text-neutral-500">{rows.length} platform komunitas</p>
        </div>
        <button
          onClick={() => setForm({ ...EMPTY, sort_order: rows.length + 1 })}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 text-white font-semibold rounded-full px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Tambah Komunitas
        </button>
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
              <th className="p-3 font-medium">Platform</th>
              <th className="p-3 font-medium">Member</th>
              <th className="p-3 font-medium">Fitur</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium">Visibilitas</th>
              <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton cols={7} rows={4} />
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-neutral-500">
                  Belum ada komunitas.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const Icon = COMMUNITY_ICONS[r.icon] || COMMUNITY_ICONS.crown;
                return (
                  <tr key={r.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                    <td className="p-3 text-neutral-400">{r.sort_order}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-[#F4622A]/10 text-[#F4622A] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="font-semibold">{r.title}</div>
                          {r.link && r.link !== "#" && (
                            <a
                              href={r.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-[#F4622A] truncate max-w-xs"
                            >
                              {r.link} <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-neutral-500">{r.members}</td>
                    <td className="p-3 text-neutral-500">
                      {(r.features || []).length} poin
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs ${
                          r.status === "Active"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs ${
                          r.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {r.is_active ? "Ditampilkan" : "Disembunyikan"}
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
                          onClick={() => openEdit(r)}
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
        title="Hapus Komunitas?"
        message={
          deleteTarget
            ? `Kartu komunitas "${deleteTarget.title}" akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <Drawer
          title={form.id ? "Edit Komunitas" : "Tambah Komunitas"}
          subtitle={form.id ? `ID #${form.id}` : "Tambahkan platform komunitas baru"}
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
        >
          <Section title="Informasi Platform">
            <Field label="Nama Platform" required>
              <input
                required
                className={inputCls}
                placeholder="mis. Chess.com Club"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Ikon">
                <select
                  className={inputCls}
                  value={form.icon}
                  onChange={(e) => set("icon", e.target.value)}
                >
                  {ICON_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Status Tombol">
                <select
                  className={inputCls}
                  value={form.status}
                  onChange={(e) => set("status", e.target.value)}
                >
                  <option value="Active">Active (Bisa Diklik)</option>
                  <option value="Coming Soon">Coming Soon (Nonaktif)</option>
                </select>
              </Field>
              <Field label="Label Jumlah Member" hint="mis. 100+ Members">
                <input
                  className={inputCls}
                  value={form.members}
                  onChange={(e) => set("members", e.target.value)}
                />
              </Field>
              <Field label="Urutan tampil" hint="Kecil tampil duluan">
                <input
                  type="number"
                  className={inputCls}
                  value={form.sort_order}
                  onChange={(e) => set("sort_order", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Link Undangan / URL" hint="Kosongkan atau '#' jika Coming Soon">
              <input
                className={inputCls}
                placeholder="https://..."
                value={form.link}
                onChange={(e) => set("link", e.target.value)}
              />
            </Field>
          </Section>

          <Section title="Deskripsi & Fitur">
            <Field label="Deskripsi" required>
              <textarea
                required
                rows={4}
                className={`${inputCls} leading-relaxed`}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <Field label="Fitur Utama" hint="Satu baris per poin">
              <textarea
                rows={5}
                className={`${inputCls} leading-relaxed`}
                placeholder={"Turnamen Rutin\nDiskusi Strategi\nRating Games"}
                value={form.featuresText}
                onChange={(e) => set("featuresText", e.target.value)}
              />
            </Field>
          </Section>

          <Section title="Visibilitas">
            <Toggle
              checked={form.is_active}
              onChange={(v) => set("is_active", v)}
              label="Tampilkan di halaman Komunitas"
              description="Matikan untuk menyembunyikan kartu ini sementara"
            />
          </Section>
        </Drawer>
      )}
    </AdminLayout>
  );
};

export default AdminCommunities;
