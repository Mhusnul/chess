import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  ImageOff,
  Link as LinkIcon,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Upload,
  X,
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
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import { formatRupiah } from "../hooks/useCourseDataFixed";

export const ORDER_STATUS = {
  pending: {
    label: "Menunggu Verifikasi",
    badge: "border-amber-400/35 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  paid: {
    label: "Dibayar",
    badge: "border-sky-400/35 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-400",
  },
  completed: {
    label: "Selesai",
    badge: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
  cancelled: {
    label: "Dibatalkan",
    badge: "border-red-400/35 bg-red-400/10 text-red-200",
    dot: "bg-red-400",
  },
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const cleanPhone = (p = "") => {
  const d = String(p).replace(/\D/g, "");
  return d.startsWith("0") ? "62" + d.slice(1) : d;
};

const AdminOrders = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [loadingProof, setLoadingProof] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [catalogBooksMap, setCatalogBooksMap] = useState({});
  const [ebookDrafts, setEbookDrafts] = useState({});
  const [uploadingItemId, setUploadingItemId] = useState(null);
  const [previewingItemId, setPreviewingItemId] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: err } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const stats = useMemo(() => {
    const pending = rows.filter((r) => r.status === "pending").length;
    const paidRows = rows.filter(
      (r) => r.status === "paid" || r.status === "completed",
    );
    const revenue = paidRows.reduce((s, r) => s + (r.total_amount || 0), 0);
    return {
      total: rows.length,
      pending,
      verified: paidRows.length,
      revenue,
    };
  }, [rows]);

  const openDetail = async (order) => {
    setSelected({ ...order });
    setProofUrl("");
    const bookItems = (order.order_items || []).filter(
      (it) => it.item_type === "book",
    );
    const initialDrafts = {};
    for (const it of bookItems) {
      initialDrafts[it.id] = {
        ebook_file_path: it.ebook_file_path || "",
        ebook_file_name: it.ebook_file_name || "",
        ebook_external_url: it.ebook_external_url || "",
        ebook_sent_at: it.ebook_sent_at || null,
      };
    }
    setEbookDrafts(initialDrafts);

    const bookIds = [
      ...new Set(bookItems.map((it) => it.item_id).filter(Boolean)),
    ];
    if (bookIds.length > 0) {
      const { data: bookRows } = await supabase
        .from("books")
        .select("id, title, ebook_file_path, ebook_file_name")
        .in("id", bookIds);
      const map = {};
      for (const b of bookRows || []) map[b.id] = b;
      setCatalogBooksMap(map);
    } else {
      setCatalogBooksMap({});
    }

    if (order.payment_proof_path) {
      setLoadingProof(true);
      const { data, error: err } = await supabase.storage
        .from("payment-proofs")
        .createSignedUrl(order.payment_proof_path, 3600);
      if (!err && data?.signedUrl) setProofUrl(data.signedUrl);
      setLoadingProof(false);
    }
  };

  const syncItemPatch = (itemId, patch) => {
    setEbookDrafts((prev) => ({
      ...prev,
      [itemId]: { ...(prev[itemId] || {}), ...patch },
    }));
    setSelected((prev) =>
      prev
        ? {
            ...prev,
            order_items: (prev.order_items || []).map((it) =>
              it.id === itemId ? { ...it, ...patch } : it,
            ),
          }
        : prev,
    );
    setRows((rs) =>
      rs.map((r) =>
        r.id === selected?.id
          ? {
              ...r,
              order_items: (r.order_items || []).map((it) =>
                it.id === itemId ? { ...it, ...patch } : it,
              ),
            }
          : r,
      ),
    );
  };

  const uploadOrderEbook = async (item, file) => {
    if (!file || !selected) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("File e-book harus berformat PDF (.pdf).");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("Ukuran file PDF maksimal 50 MB.");
      return;
    }

    setUploadingItemId(item.id);
    setError("");
    const storagePath = `orders/${selected.id}/${item.id}-${Date.now()}.pdf`;
    const { error: upErr } = await supabase.storage
      .from("ebook-files")
      .upload(storagePath, file, {
        contentType: "application/pdf",
        cacheControl: "3600",
      });
    if (upErr) {
      setUploadingItemId(null);
      setError("Gagal mengunggah PDF e-book: " + upErr.message);
      return;
    }

    const oldPath = ebookDrafts[item.id]?.ebook_file_path || item.ebook_file_path;
    const sentAt = new Date().toISOString();
    const patch = {
      ebook_file_path: storagePath,
      ebook_file_name: file.name,
      ebook_sent_at: sentAt,
    };

    const { error: dbErr } = await supabase
      .from("order_items")
      .update(patch)
      .eq("id", item.id);
    setUploadingItemId(null);

    if (dbErr) {
      await supabase.storage.from("ebook-files").remove([storagePath]);
      setError("Gagal menyimpan file e-book ke pesanan: " + dbErr.message);
      return;
    }

    if (oldPath && oldPath.startsWith(`orders/${selected.id}/`)) {
      await supabase.storage.from("ebook-files").remove([oldPath]);
    }
    syncItemPatch(item.id, patch);
  };

  const applyCatalogEbook = async (item, catalogBook) => {
    if (!catalogBook?.ebook_file_path) return;
    setUploadingItemId(item.id);
    setError("");
    const sentAt = new Date().toISOString();
    const patch = {
      ebook_file_path: catalogBook.ebook_file_path,
      ebook_file_name:
        catalogBook.ebook_file_name || `${catalogBook.title || item.title}.pdf`,
      ebook_sent_at: sentAt,
    };
    const { error: dbErr } = await supabase
      .from("order_items")
      .update(patch)
      .eq("id", item.id);
    setUploadingItemId(null);
    if (dbErr) {
      setError("Gagal menerapkan PDF katalog: " + dbErr.message);
      return;
    }
    syncItemPatch(item.id, patch);
  };

  const clearOrderEbook = async (item) => {
    if (!selected) return;
    setUploadingItemId(item.id);
    setError("");
    const oldPath = ebookDrafts[item.id]?.ebook_file_path || item.ebook_file_path;
    const patch = {
      ebook_file_path: null,
      ebook_file_name: null,
      ebook_external_url: null,
      ebook_sent_at: null,
    };
    const { error: dbErr } = await supabase
      .from("order_items")
      .update(patch)
      .eq("id", item.id);
    setUploadingItemId(null);
    if (dbErr) {
      setError("Gagal menghapus lampiran e-book: " + dbErr.message);
      return;
    }
    if (oldPath && oldPath.startsWith(`orders/${selected.id}/`)) {
      await supabase.storage.from("ebook-files").remove([oldPath]);
    }
    syncItemPatch(item.id, {
      ebook_file_path: "",
      ebook_file_name: "",
      ebook_external_url: "",
      ebook_sent_at: null,
    });
  };

  const previewOrderEbook = async (itemId, filePath) => {
    if (!filePath) return;
    setPreviewingItemId(itemId);
    const { data, error: err } = await supabase.storage
      .from("ebook-files")
      .createSignedUrl(filePath, 3600);
    setPreviewingItemId(null);
    if (err || !data?.signedUrl) {
      setError("Gagal membuka pratinjau PDF: " + (err?.message || "URL tidak tersedia"));
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (statusFilter === "all" || r.status === statusFilter) &&
        (!q ||
          `${r.order_code} ${r.customer_name} ${r.phone} ${r.email}`
            .toLowerCase()
            .includes(q)),
    );
  }, [rows, search, statusFilter]);

  const saveDetail = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const { error: err } = await supabase
      .from("orders")
      .update({ status: selected.status, admin_note: selected.admin_note })
      .eq("id", selected.id);
    if (err) {
      setSaving(false);
      return setError(err.message);
    }

    let updatedItems = selected.order_items || [];
    const bookItems = updatedItems.filter((it) => it.item_type === "book");
    for (const it of bookItems) {
      const draft = ebookDrafts[it.id];
      if (!draft) continue;
      const nextUrl = (draft.ebook_external_url || "").trim();
      const prevUrl = it.ebook_external_url || "";
      const hasAttachment = Boolean(draft.ebook_file_path || nextUrl);
      const nextSentAt =
        hasAttachment && !draft.ebook_sent_at
          ? new Date().toISOString()
          : draft.ebook_sent_at;

      if (nextUrl !== prevUrl || nextSentAt !== it.ebook_sent_at) {
        const { error: itemErr } = await supabase
          .from("order_items")
          .update({
            ebook_external_url: nextUrl || null,
            ebook_sent_at: nextSentAt,
          })
          .eq("id", it.id);
        if (itemErr) {
          setSaving(false);
          return setError(itemErr.message);
        }
        updatedItems = updatedItems.map((rowItem) =>
          rowItem.id === it.id
            ? {
                ...rowItem,
                ebook_external_url: nextUrl || null,
                ebook_sent_at: nextSentAt,
              }
            : rowItem,
        );
      }
    }

    setSaving(false);
    setRows((rs) =>
      rs.map((r) =>
        r.id === selected.id
          ? {
              ...r,
              status: selected.status,
              admin_note: selected.admin_note,
              order_items: updatedItems,
            }
          : r,
      ),
    );
    setSelected(null);
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    if (deleteTarget.payment_proof_path) {
      await supabase.storage
        .from("payment-proofs")
        .remove([deleteTarget.payment_proof_path]);
    }
    const orderEbookPaths = (deleteTarget.order_items || [])
      .map((it) => it.ebook_file_path)
      .filter((p) => p && p.startsWith(`orders/${deleteTarget.id}/`));
    if (orderEbookPaths.length > 0) {
      await supabase.storage.from("ebook-files").remove(orderEbookPaths);
    }
    const { error: err } = await supabase
      .from("orders")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);
    const removedId = deleteTarget.id;
    setDeleteTarget(null);
    if (err) return setError(err.message);
    if (selected?.id === removedId) setSelected(null);
    load(false);
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Verifikasi & E-Book Delivery"
        icon={ShoppingBag}
        title="Pesanan"
        subtitle="Verifikasi bukti transfer QRIS, aktifkan kuota kelas, dan kirim file PDF e-book ke pembeli."
        actions={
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
        }
      />

      {/* 4-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Total Pesanan</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.total} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Menunggu Verifikasi</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={stats.pending} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Dibayar / Selesai</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.verified} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Pendapatan Lunas</span>
            <p className="mt-1.5 font-instrument-serif text-2xl tabular-nums text-[#B19EEF] sm:text-3xl">
              Rp {Number(stats.revenue).toLocaleString("id-ID")}
            </p>
          </div>
        </div>
      </SpotlightCard>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Main Orders Ledger Panel (React Bits Pro billing-1) */}
      <section className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode order, nama, atau HP…"
                className={`${RB_SEARCH_INPUT} w-56 sm:w-64`}
              />
            </div>

            <div className={RB_SEG_TRACK}>
              {[
                { key: "all", label: "Semua" },
                ...Object.entries(ORDER_STATUS).map(([key, v]) => ({
                  key,
                  label: key === "pending" ? "Menunggu" : v.label,
                })),
              ].map((t) => (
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
          </div>

          <span className="font-mono text-xs tabular-nums text-neutral-400">
            {filtered.length} pesanan
          </span>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={7} rows={6} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-neutral-500"
                    >
                      Belum ada pesanan yang cocok.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const st = ORDER_STATUS[r.status] || ORDER_STATUS.pending;
                    const itemCount = (r.order_items || []).reduce(
                      (s, i) => s + i.quantity,
                      0,
                    );
                    const bookItems = (r.order_items || []).filter(
                      (i) => i.item_type === "book",
                    );
                    const allBooksSent =
                      bookItems.length > 0 &&
                      bookItems.every(
                        (i) => i.ebook_file_path || i.ebook_external_url,
                      );

                    return (
                      <tr
                        key={r.id}
                        onClick={() => openDetail(r)}
                        className="cursor-pointer transition-colors hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-block rounded-md border border-[#B19EEF]/25 bg-[#B19EEF]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#d8ccff]">
                            {r.order_code}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#fafafa]">
                            {r.customer_name}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-neutral-500">
                            {r.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-neutral-300">
                            {itemCount} item
                          </div>
                          {bookItems.length > 0 && r.status !== "cancelled" && (
                            <span
                              className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                allBooksSent
                                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                                  : "border-amber-400/30 bg-amber-400/10 text-amber-200"
                              }`}
                            >
                              <FileText className="h-2.5 w-2.5" />
                              {allBooksSent
                                ? "PDF Terkirim"
                                : "PDF Belum Dikirim"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono font-semibold tabular-nums text-[#fafafa]">
                          {formatRupiah(r.total_amount)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${st.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                            />
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-neutral-400">
                          {fmtDate(r.created_at)}
                        </td>
                        <td
                          className="px-4 py-3.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              title="Detail"
                              onClick={() => openDetail(r)}
                              className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Hapus"
                              onClick={() => setDeleteTarget(r)}
                              className={`${RB_DANGER_BTN} h-8 w-8 px-0`}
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
      </section>

      <RbConfirmModal
        open={!!deleteTarget}
        title="Hapus Pesanan?"
        message={
          deleteTarget
            ? `Pesanan ${deleteTarget.order_code} (${deleteTarget.customer_name}) beserta bukti pembayarannya akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {selected && (
        <RbDrawer
          title={selected.order_code}
          subtitle={`Dibuat ${fmtDate(selected.created_at)}`}
          onClose={() => setSelected(null)}
          onSubmit={saveDetail}
          saving={saving}
          submitLabel="Simpan Perubahan"
        >
          <RbSection title="Status Pesanan">
            {selected.status === "pending" && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
                <strong>Verifikasi CMS:</strong> Cek bukti pembayaran di bawah.
                Jika pesanan berisi E-Book, unggah PDF-nya di bagian Pengiriman
                E-Book, lalu ubah status ke <strong>Dibayar</strong> atau{" "}
                <strong>Selesai</strong> agar e-book &amp; paket kelas otomatis
                aktif di akun pembeli.
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(ORDER_STATUS).map(([key, v]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelected((s) => ({ ...s, status: key }))}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                    selected.status === key
                      ? "border-[#B19EEF]/50 bg-[#1e1c2e] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                      : "border-white/[0.08] bg-[#0a0a0e] text-neutral-400 hover:border-white/20 hover:text-neutral-200"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${v.dot}`} />
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
            <RbField label="Catatan Admin" hint="Tampil di riwayat order pembeli">
              <textarea
                rows={2}
                className={RB_INPUT}
                placeholder="Catatan verifikasi / pengiriman..."
                value={selected.admin_note || ""}
                onChange={(e) =>
                  setSelected((s) => ({ ...s, admin_note: e.target.value }))
                }
              />
            </RbField>
          </RbSection>

          {(selected.order_items || []).some((it) => it.item_type === "book") && (
            <RbSection title="Pengiriman E-Book (PDF)">
              <div className="rounded-xl border border-[#B19EEF]/25 bg-[#B19EEF]/10 px-4 py-3 text-xs leading-relaxed text-[#e9e0ff]">
                Upload file PDF e-book (atau gunakan PDF default katalog / link)
                untuk setiap buku di bawah, lalu pastikan status pesanan{" "}
                <strong>Dibayar</strong> atau <strong>Selesai</strong>.
              </div>

              <div className="space-y-3">
                {(selected.order_items || [])
                  .filter((it) => it.item_type === "book")
                  .map((it) => {
                    const draft = ebookDrafts[it.id] || {};
                    const catBook = catalogBooksMap[it.item_id];
                    const hasPdf = Boolean(
                      draft.ebook_file_path ||
                        (draft.ebook_external_url || "").trim(),
                    );
                    const isBusy = uploadingItemId === it.id;

                    return (
                      <div
                        key={it.id}
                        className="space-y-3 rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <BookOpen className="h-4 w-4 shrink-0 text-[#B19EEF]" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#fafafa]">
                                {it.title}
                              </p>
                              <p className="font-mono text-[11px] text-neutral-400">
                                {it.quantity} buku
                              </p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              hasPdf
                                ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
                                : "border-amber-400/30 bg-amber-400/10 text-amber-200"
                            }`}
                          >
                            {hasPdf ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> PDF Siap
                              </>
                            ) : (
                              "Belum Ada PDF"
                            )}
                          </span>
                        </div>

                        {draft.ebook_file_path && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#14141c] px-3 py-2 text-xs">
                            <div className="flex min-w-0 items-center gap-2">
                              <FileText className="h-4 w-4 shrink-0 text-[#B19EEF]" />
                              <span className="truncate font-mono text-neutral-200">
                                {draft.ebook_file_name || "ebook.pdf"}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                disabled={previewingItemId === it.id}
                                onClick={() =>
                                  previewOrderEbook(it.id, draft.ebook_file_path)
                                }
                                className={`${RB_SECONDARY_BTN} h-7 px-2.5 text-[11px]`}
                              >
                                {previewingItemId === it.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <ExternalLink className="h-3 w-3" />
                                )}
                                <span>Buka PDF</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => clearOrderEbook(it)}
                                className={`${RB_DANGER_BTN} h-7 w-7 px-0`}
                                title="Hapus lampiran"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            className={`${RB_PRIMARY_BTN} h-8 ${
                              isBusy ? "pointer-events-none opacity-60" : ""
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {isBusy
                                ? "Mengunggah..."
                                : draft.ebook_file_path
                                  ? "Ganti PDF"
                                  : "Upload PDF (maks 50 MB)"}
                            </span>
                            <input
                              type="file"
                              accept="application/pdf"
                              disabled={isBusy}
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) uploadOrderEbook(it, file);
                              }}
                            />
                          </label>

                          {catBook?.ebook_file_path &&
                            draft.ebook_file_path !== catBook.ebook_file_path && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => applyCatalogEbook(it, catBook)}
                                className={`${RB_ACCENT_BTN} h-8`}
                              >
                                <FileText className="h-3.5 w-3.5 text-[#B19EEF]" />
                                <span>Pakai PDF Default Katalog</span>
                              </button>
                            )}
                        </div>

                        <div>
                          <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-neutral-400">
                            <LinkIcon className="h-3 w-3" /> atau tempel link
                            PDF / Google Drive (opsional)
                          </label>
                          <input
                            type="url"
                            placeholder="https://drive.google.com/..."
                            value={draft.ebook_external_url || ""}
                            onChange={(e) =>
                              setEbookDrafts((prev) => ({
                                ...prev,
                                [it.id]: {
                                  ...(prev[it.id] || {}),
                                  ebook_external_url: e.target.value,
                                },
                              }))
                            }
                            className={RB_INPUT}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </RbSection>
          )}

          <RbSection title="Data Pelanggan">
            <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0a0a0e] text-xs">
              <div className="flex justify-between gap-2 px-4 py-3">
                <span className="text-neutral-400">Nama</span>
                <span className="text-right font-semibold text-[#fafafa]">
                  {selected.customer_name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="text-neutral-400">WhatsApp / HP</span>
                <a
                  href={`https://wa.me/${cleanPhone(selected.phone)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-200 hover:bg-emerald-400/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {selected.phone}
                </a>
              </div>
              {selected.email && (
                <div className="flex justify-between gap-2 px-4 py-3">
                  <span className="text-neutral-400">Email</span>
                  <span className="text-right font-mono text-neutral-200">
                    {selected.email}
                  </span>
                </div>
              )}
              {selected.address && (
                <div className="px-4 py-3">
                  <span className="mb-1 block text-[11px] text-neutral-400">
                    Alamat
                  </span>
                  <p className="whitespace-pre-line text-neutral-200">
                    {selected.address}
                  </p>
                </div>
              )}
              {selected.notes && (
                <div className="px-4 py-3">
                  <span className="mb-1 block text-[11px] text-neutral-400">
                    Catatan Pembeli
                  </span>
                  <p className="whitespace-pre-line text-neutral-200">
                    {selected.notes}
                  </p>
                </div>
              )}
            </div>
          </RbSection>

          <RbSection title="Rincian Item">
            <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0a0a0e]">
              {(selected.order_items || []).map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <span className="mr-2 rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase text-neutral-300">
                      {it.item_type === "course" ? "Kelas" : "Buku"}
                    </span>
                    <span className="font-medium capitalize text-[#fafafa]">
                      {it.title}
                    </span>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-neutral-400">
                      <span>
                        {it.quantity}{" "}
                        {it.item_type === "course" ? "pertemuan" : "buku"} ×{" "}
                        {formatRupiah(it.price)}
                      </span>
                      {it.item_type === "course" &&
                        Number(it.bonus_sessions) > 0 && (
                          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-sans text-[10px] font-medium text-emerald-200">
                            +{it.bonus_sessions} bonus sesi (total{" "}
                            {it.quantity + Number(it.bonus_sessions)} kuota)
                          </span>
                        )}
                    </div>
                  </div>
                  <div className="shrink-0 font-mono font-semibold tabular-nums text-[#fafafa]">
                    {formatRupiah(it.subtotal)}
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3.5 text-sm font-semibold">
                <span className="text-neutral-300">Total</span>
                <span className="font-instrument-serif text-2xl text-[#B19EEF]">
                  {formatRupiah(selected.total_amount)}
                </span>
              </div>
            </div>
          </RbSection>

          <RbSection title="Bukti Pembayaran">
            {loadingProof ? (
              <div className="h-52 w-full animate-pulse rounded-xl bg-white/[0.05]" />
            ) : !selected.payment_proof_path || !proofUrl ? (
              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-5 text-xs text-neutral-400">
                <ImageOff className="h-5 w-5 text-neutral-500" />
                Tidak ada lampiran bukti bayar.
              </div>
            ) : selected.payment_proof_path.endsWith(".pdf") ? (
              <a
                href={proofUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-white/[0.1] bg-[#0a0a0e] p-4 text-xs font-medium text-[#fafafa] transition hover:border-[#B19EEF]/40"
              >
                <span className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#B19EEF]" /> Buka PDF Bukti
                  Bayar
                </span>
                <ExternalLink className="h-4 w-4 text-neutral-400" />
              </a>
            ) : (
              <div className="space-y-2">
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-2"
                >
                  <img
                    src={proofUrl}
                    alt="Bukti pembayaran"
                    className="max-h-96 w-full rounded-lg object-contain"
                  />
                </a>
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#B19EEF]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Buka ukuran penuh di
                  tab baru
                </a>
              </div>
            )}
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminOrders;
