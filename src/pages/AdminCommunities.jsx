import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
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
import { COMMUNITY_ICONS } from "./Community";

const ICON_OPTIONS = [
  { value: "crown", label: "Mahkota (Chess Club)" },
  { value: "message", label: "Chat (WhatsApp / Discord)" },
  { value: "newspaper", label: "Koran (Berita / Info)" },
  { value: "users", label: "Grup / Member" },
  { value: "globe", label: "Website / Global" },
];

const STATUS_TABS = [
  { key: "all", label: "Semua" },
  { key: "Active", label: "Active" },
  { key: "Coming Soon", label: "Coming Soon" },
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
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: err } = await supabase
      .from("communities")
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
      activeStatus: rows.filter((r) => r.status === "Active").length,
      comingSoon: rows.filter((r) => r.status !== "Active").length,
      visible: rows.filter((r) => r.is_active).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return `${r.title} ${r.description} ${r.members} ${r.link}`
        .toLowerCase()
        .includes(q);
    });
  }, [rows, search, statusFilter]);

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
    load(false);
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("communities")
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
      <AdminPageHeader
        eyebrow="Jaringan & Kanal Komunitas"
        icon={Users}
        title="Kelola Komunitas"
        subtitle={`${stats.visible} kanal tampil di halaman publik dari total ${stats.total} platform komunitas.`}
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
              <span>Tambah Komunitas</span>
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
            <span className="text-xs text-neutral-400">Total Platform</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Status Active</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.activeStatus} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Coming Soon</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={stats.comingSoon} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Tampil di Web</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={stats.visible} duration={0.7} />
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

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari platform atau member…"
              className={RB_SEARCH_INPUT}
            />
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Platform</th>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Fitur</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Visibilitas</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={7} rows={4} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-sm text-neutral-500"
                    >
                      Belum ada platform komunitas yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const Icon = COMMUNITY_ICONS[r.icon] || COMMUNITY_ICONS.crown;
                    return (
                      <tr
                        key={r.id}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-500">
                          #{r.sort_order}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#B19EEF]/25 bg-[#B19EEF]/12 text-[#B19EEF]">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium text-[#fafafa]">
                                {r.title}
                              </div>
                              {r.link && r.link !== "#" && (
                                <a
                                  href={r.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex max-w-xs items-center gap-1 truncate font-mono text-[11px] text-neutral-500 transition hover:text-[#B19EEF]"
                                >
                                  <span className="truncate">{r.link}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-neutral-300">
                          {r.members}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-400">
                          {(r.features || []).length} poin
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              r.status === "Active"
                                ? "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                                : "border border-amber-400/30 bg-amber-500/15 text-amber-200"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              r.is_active
                                ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                                : "border border-white/[0.1] bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            {r.is_active ? "Ditampilkan" : "Disembunyikan"}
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
        <RbDrawer
          title={form.id ? "Edit Komunitas" : "Tambah Komunitas"}
          subtitle={
            form.id ? `ID #${form.id}` : "Tambahkan platform komunitas baru"
          }
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
        >
          <RbSection title="Informasi Platform">
            <RbField label="Nama Platform" required>
              <input
                required
                className={RB_INPUT}
                placeholder="mis. Chess.com Club"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </RbField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField label="Ikon">
                <select
                  className={RB_INPUT}
                  value={form.icon}
                  onChange={(e) => set("icon", e.target.value)}
                >
                  {ICON_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </RbField>
              <RbField label="Status Tombol">
                <select
                  className={RB_INPUT}
                  value={form.status}
                  onChange={(e) => set("status", e.target.value)}
                >
                  <option value="Active">Active (Bisa Diklik)</option>
                  <option value="Coming Soon">Coming Soon (Nonaktif)</option>
                </select>
              </RbField>
              <RbField label="Label Jumlah Member" hint="mis. 100+ Members">
                <input
                  className={RB_INPUT}
                  value={form.members}
                  onChange={(e) => set("members", e.target.value)}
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
            <RbField
              label="Link Undangan / URL"
              hint="Kosongkan atau '#' jika Coming Soon"
            >
              <input
                className={RB_INPUT}
                placeholder="https://..."
                value={form.link}
                onChange={(e) => set("link", e.target.value)}
              />
            </RbField>
          </RbSection>

          <RbSection title="Deskripsi & Fitur">
            <RbField label="Deskripsi" required>
              <textarea
                required
                rows={4}
                className={`${RB_INPUT} leading-relaxed`}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </RbField>
            <RbField label="Fitur Utama" hint="Satu baris per poin">
              <textarea
                rows={5}
                className={`${RB_INPUT} leading-relaxed`}
                placeholder={"Turnamen Rutin\nDiskusi Strategi\nRating Games"}
                value={form.featuresText}
                onChange={(e) => set("featuresText", e.target.value)}
              />
            </RbField>
          </RbSection>

          <RbSection title="Visibilitas">
            <RbToggle
              checked={form.is_active}
              onChange={(v) => set("is_active", v)}
              label="Tampilkan di halaman Komunitas"
              description="Matikan untuk menyembunyikan kartu ini sementara"
            />
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminCommunities;
