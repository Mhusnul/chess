import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Search,
  Eye,
  Trash2,
  ExternalLink,
  MessageCircle,
  FileText,
  ImageOff,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import { Drawer, Field, Section, TableSkeleton, ConfirmModal, Skeleton, inputCls } from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import { formatRupiah } from "../hooks/useCourseDataFixed";

export const ORDER_STATUS = {
  pending: { label: "Menunggu Verifikasi", badge: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  paid: { label: "Dibayar", badge: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  completed: { label: "Selesai", badge: "bg-green-100 text-green-700", dot: "bg-green-500" },
  cancelled: { label: "Dibatalkan", badge: "bg-red-100 text-red-700", dot: "bg-red-500" },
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
  const d = p.replace(/\D/g, "");
  return d.startsWith("0") ? "62" + d.slice(1) : d;
};

const AdminOrders = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [loadingProof, setLoadingProof] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = async (order) => {
    setSelected({ ...order });
    setProofUrl("");
    if (order.payment_proof_path) {
      setLoadingProof(true);
      const { data, error: err } = await supabase.storage
        .from("payment-proofs")
        .createSignedUrl(order.payment_proof_path, 3600);
      if (!err && data?.signedUrl) setProofUrl(data.signedUrl);
      setLoadingProof(false);
    }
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
    setSaving(false);
    if (err) return setError(err.message);
    setRows((rs) =>
      rs.map((r) =>
        r.id === selected.id
          ? { ...r, status: selected.status, admin_note: selected.admin_note }
          : r,
      ),
    );
    setSelected(null);
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    if (deleteTarget.payment_proof_path) {
      await supabase.storage.from("payment-proofs").remove([deleteTarget.payment_proof_path]);
    }
    const { error: err } = await supabase.from("orders").delete().eq("id", deleteTarget.id);
    setDeleting(false);
    const removedId = deleteTarget.id;
    setDeleteTarget(null);
    if (err) return setError(err.message);
    if (selected?.id === removedId) setSelected(null);
    load();
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Pesanan</h1>
          <p className="text-sm text-neutral-500">{rows.length} pesanan masuk</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode order, nama, atau nomor HP..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {[
            { key: "all", label: "Semua" },
            ...Object.entries(ORDER_STATUS).map(([key, v]) => ({ key, label: v.label })),
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setStatusFilter(t.key)}
              className={`text-sm rounded-full px-4 py-2 ${
                statusFilter === t.key
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-600 hover:bg-neutral-200"
              }`}
            >
              {t.label}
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
              <th className="p-3 rounded-l-xl font-medium">Order ID</th>
              <th className="p-3 font-medium">Pelanggan</th>
              <th className="p-3 font-medium">Item</th>
              <th className="p-3 font-medium">Total</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium">Tanggal</th>
              <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton cols={7} rows={6} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-neutral-500">
                  Belum ada pesanan.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const st = ORDER_STATUS[r.status] || ORDER_STATUS.pending;
                const itemCount = (r.order_items || []).reduce((s, i) => s + i.quantity, 0);
                return (
                  <tr
                    key={r.id}
                    onClick={() => openDetail(r)}
                    className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50 cursor-pointer"
                  >
                    <td className="p-3 font-mono text-xs font-semibold">{r.order_code}</td>
                    <td className="p-3">
                      <div className="font-semibold">{r.customer_name}</div>
                      <div className="text-xs text-neutral-500">{r.phone}</div>
                    </td>
                    <td className="p-3 text-neutral-500">{itemCount} item</td>
                    <td className="p-3 font-semibold text-[#F4622A]">
                      {formatRupiah(r.total_amount)}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${st.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </td>
                    <td className="p-3 text-neutral-500 text-xs">{fmtDate(r.created_at)}</td>
                    <td className="p-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <button
                          title="Detail"
                          onClick={() => openDetail(r)}
                          className="p-2 rounded-lg hover:bg-neutral-100"
                        >
                          <Eye className="w-4 h-4" />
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
        <Drawer
          title={selected.order_code}
          subtitle={`Dibuat ${fmtDate(selected.created_at)}`}
          onClose={() => setSelected(null)}
          onSubmit={saveDetail}
          saving={saving}
          submitLabel="Simpan Perubahan"
        >
          <Section title="Status Pesanan">
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(ORDER_STATUS).map(([key, v]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelected((s) => ({ ...s, status: key }))}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-medium text-left transition ${
                    selected.status === key
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${v.dot}`} />
                  {v.label}
                </button>
              ))}
            </div>
            <Field label="Catatan Admin" hint="Internal">
              <textarea
                rows={2}
                className={inputCls}
                placeholder="Catatan verifikasi / pengiriman..."
                value={selected.admin_note || ""}
                onChange={(e) => setSelected((s) => ({ ...s, admin_note: e.target.value }))}
              />
            </Field>
          </Section>

          <Section title="Data Pelanggan">
            <div className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-neutral-500">Nama</span>
                <span className="font-semibold text-right">{selected.customer_name}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-neutral-500">WhatsApp / HP</span>
                <a
                  href={`https://wa.me/${cleanPhone(selected.phone)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-green-700 bg-green-50 hover:bg-green-100 px-2.5 py-1 rounded-full text-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {selected.phone}
                </a>
              </div>
              {selected.email && (
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Email</span>
                  <span className="text-right">{selected.email}</span>
                </div>
              )}
              {selected.address && (
                <div className="pt-2 border-t border-neutral-100">
                  <span className="block text-xs text-neutral-400 mb-0.5">Alamat</span>
                  <p className="text-neutral-800 whitespace-pre-line">{selected.address}</p>
                </div>
              )}
              {selected.notes && (
                <div className="pt-2 border-t border-neutral-100">
                  <span className="block text-xs text-neutral-400 mb-0.5">Catatan Pembeli</span>
                  <p className="text-neutral-800 whitespace-pre-line">{selected.notes}</p>
                </div>
              )}
            </div>
          </Section>

          <Section title="Rincian Item">
            <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100">
              {(selected.order_items || []).map((it) => (
                <div key={it.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 mr-2">
                      {it.item_type === "course" ? "Kelas" : "Buku"}
                    </span>
                    <span className="font-medium">{it.title}</span>
                    <div className="text-xs text-neutral-500 mt-0.5">
                      {it.quantity} × {formatRupiah(it.price)}
                    </div>
                  </div>
                  <div className="font-semibold shrink-0">{formatRupiah(it.subtotal)}</div>
                </div>
              ))}
              <div className="p-3.5 flex items-center justify-between font-bold text-base">
                <span>Total</span>
                <span className="text-[#F4622A]">{formatRupiah(selected.total_amount)}</span>
              </div>
            </div>
          </Section>

          <Section title="Bukti Pembayaran">
            {loadingProof ? (
              <Skeleton className="w-full h-56 rounded-2xl" />
            ) : !selected.payment_proof_path || !proofUrl ? (
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 flex items-center gap-3 text-sm text-neutral-500">
                <ImageOff className="w-5 h-5 text-neutral-400" />
                Tidak ada lampiran bukti bayar.
              </div>
            ) : selected.payment_proof_path.endsWith(".pdf") ? (
              <a
                href={proofUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between bg-white rounded-2xl border border-neutral-200 p-4 text-sm font-medium hover:border-[#F4622A]"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#F4622A]" /> Buka PDF Bukti Bayar
                </span>
                <ExternalLink className="w-4 h-4 text-neutral-400" />
              </a>
            ) : (
              <div className="space-y-2">
                <a href={proofUrl} target="_blank" rel="noreferrer" className="block">
                  <img
                    src={proofUrl}
                    alt="Bukti pembayaran"
                    className="w-full max-h-96 object-contain bg-white rounded-2xl border border-neutral-200 p-2"
                  />
                </a>
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Buka ukuran penuh di tab baru
                </a>
              </div>
            )}
          </Section>
        </Drawer>
      )}
    </AdminLayout>
  );
};

export default AdminOrders;
