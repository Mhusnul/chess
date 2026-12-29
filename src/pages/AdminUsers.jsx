import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import BlurText from "../components/reactbits/BlurText";
import ShinyText from "../components/reactbits/ShinyText";
import CountUp from "../components/reactbits/CountUp";
import { supabase } from "../utils/supabase";

const RB_PANEL =
  "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111116] text-[#fafafa]";
const RB_PANEL_HEAD =
  "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5";
const RB_PANEL_BODY =
  "mx-1.5 mb-1.5 flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#0a0a0e]";
const RB_SECONDARY_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#16161d] px-3 text-xs font-medium text-[#fafafa] transition hover:border-white/25 hover:bg-[#1e1e28] active:scale-[0.98] disabled:opacity-50";

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Belum pernah";

const fmtRp = (n) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

const cleanPhone = (p = "") => {
  const d = String(p).replace(/\D/g, "");
  if (!d) return "";
  return d.startsWith("0") ? `62${d.slice(1)}` : d;
};

const generateTempPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  const arr = new Uint32Array(5);
  crypto.getRandomValues(arr);
  for (let i = 0; i < arr.length; i += 1) {
    suffix += chars[arr[i] % chars.length];
  }
  return `Dziths-${suffix}`;
};

const buildResetWaMessage = (info) =>
  `Halo ${info.fullName || "Member"}, password akun Dziths Chess kamu sudah direset oleh Admin.\n\nEmail: ${info.email}\nPassword Sementara: ${info.password}\nLogin: https://www.dzithschess.com/login\n\nSetelah berhasil masuk, silakan segera ganti password di menu Akun > Profil Saya. Terima kasih!`;

const getUserStatusInfo = (u) => {
  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const isVerified = Boolean(u.email_confirmed_at);
  const lastSignInMs = u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0;
  const isActive30d = isVerified && lastSignInMs > 0 && now - lastSignInMs <= thirtyDaysMs;

  if (!isVerified) {
    return {
      key: "unverified",
      label: "Belum Verifikasi",
      cls: "border-amber-400/35 bg-amber-400/10 text-amber-200",
      dot: "bg-amber-400",
    };
  }
  if (isActive30d) {
    return {
      key: "active",
      label: "Aktif 30 Hari",
      cls: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
      dot: "bg-emerald-400",
    };
  }
  return {
    key: "verified",
    label: "Terverifikasi",
    cls: "border-sky-400/35 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-400",
  };
};

const AdminUsers = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("members"); // "members" | "active" | "buyers" | "unverified" | "admins"
  const [selected, setSelected] = useState(null);
  const [resetPassword, setResetPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(true);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState(null);
  const [copiedResetMsg, setCopiedResetMsg] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    const { data, error: err } = await supabase.rpc("get_admin_users_overview");
    if (err) setError(err.message);
    else setRows(data || []);

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(() => {
    setResetPassword("");
    setShowResetPassword(true);
    setResettingPassword(false);
    setResetError("");
    setResetSuccess(null);
    setCopiedResetMsg(false);
  }, [selected?.user_id]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!selected?.user_id) return;
    setResetError("");
    setResetSuccess(null);
    setCopiedResetMsg(false);

    if (resetPassword.length < 6) {
      setResetError("Password baru minimal 6 karakter.");
      return;
    }
    if (resetPassword.length > 72) {
      setResetError("Password baru maksimal 72 karakter.");
      return;
    }

    setResettingPassword(true);
    const savedPw = resetPassword;
    const { data, error: fnErr } = await supabase.functions.invoke(
      "admin-reset-password",
      {
        body: {
          user_id: selected.user_id,
          new_password: savedPw,
        },
      },
    );
    setResettingPassword(false);

    if (fnErr || !data?.ok) {
      let msg = fnErr?.message || "Gagal mereset password.";
      try {
        const body = await fnErr?.context?.json?.();
        if (body?.error) msg = body.error;
      } catch {
        // ignore JSON parse errors
      }
      setResetError(msg);
      return;
    }

    setResetSuccess({
      email: selected.email,
      password: savedPw,
      fullName: selected.full_name,
      phone: selected.phone,
    });
    setResetPassword("");
    if (data.email_confirmed_at && !selected.email_confirmed_at) {
      setSelected((prev) =>
        prev ? { ...prev, email_confirmed_at: data.email_confirmed_at } : prev,
      );
    }
    load(true);
  };

  const handleCopyResetMessage = async () => {
    if (!resetSuccess) return;
    try {
      await navigator.clipboard.writeText(buildResetWaMessage(resetSuccess));
      setCopiedResetMsg(true);
      setTimeout(() => setCopiedResetMsg(false), 2000);
    } catch {
      setResetError("Gagal menyalin pesan ke clipboard.");
    }
  };

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const memberRows = useMemo(() => rows.filter((u) => !u.is_admin), [rows]);
  const adminRows = useMemo(() => rows.filter((u) => u.is_admin), [rows]);

  const stats = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    let new7d = 0;
    let verifiedCount = 0;
    let active30dCount = 0;
    let buyersCount = 0;
    let unverifiedCount = 0;

    for (const u of memberRows) {
      const createdMs = u.created_at ? new Date(u.created_at).getTime() : 0;
      const lastSignInMs = u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0;
      if (createdMs > 0 && now - createdMs <= sevenDaysMs) new7d += 1;

      if (u.email_confirmed_at) {
        verifiedCount += 1;
        if (lastSignInMs > 0 && now - lastSignInMs <= thirtyDaysMs) {
          active30dCount += 1;
        }
      } else {
        unverifiedCount += 1;
      }

      if ((u.verified_orders_count || 0) > 0) buyersCount += 1;
    }

    const buyerConvPct =
      memberRows.length > 0 ? Math.round((buyersCount / memberRows.length) * 100) : 0;

    return {
      totalMembers: memberRows.length,
      totalAdmins: adminRows.length,
      new7d,
      verifiedCount,
      active30dCount,
      buyersCount,
      buyerConvPct,
      unverifiedCount,
    };
  }, [memberRows, adminRows]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const q = search.trim().toLowerCase();

    return rows.filter((u) => {
      if (filter === "members" && u.is_admin) return false;
      if (filter === "admins" && !u.is_admin) return false;
      if (filter === "active") {
        if (u.is_admin || !u.email_confirmed_at) return false;
        const lastMs = u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0;
        if (!lastMs || now - lastMs > thirtyDaysMs) return false;
      }
      if (filter === "buyers" && (u.is_admin || (u.verified_orders_count || 0) === 0)) {
        return false;
      }
      if (filter === "unverified" && (u.is_admin || Boolean(u.email_confirmed_at))) {
        return false;
      }

      if (!q) return true;
      return `${u.full_name} ${u.email} ${u.phone} ${u.chess_rating}`
        .toLowerCase()
        .includes(q);
    });
  }, [rows, filter, search]);

  const exportCsv = () => {
    const headers = [
      "Nama",
      "Email",
      "WhatsApp",
      "Rating Catur",
      "Role",
      "Status Email",
      "Order Lunas",
      "Total Belanja (IDR)",
      "Booking Sesi",
      "Testimoni",
      "Terdaftar",
      "Login Terakhir",
    ];
    const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(escape).join(","),
      ...filtered.map((u) =>
        [
          u.full_name,
          u.email,
          u.phone,
          u.chess_rating,
          u.is_admin ? "Admin" : "Member",
          u.email_confirmed_at ? "Terverifikasi" : "Belum Verifikasi",
          u.verified_orders_count || 0,
          u.total_spent || 0,
          u.bookings_count || 0,
          u.reviews_count || 0,
          u.created_at || "",
          u.last_sign_in_at || "",
        ]
          .map(escape)
          .join(","),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dziths-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/10 px-3 py-1">
            <UserCheck className="h-3.5 w-3.5 text-[#B19EEF]" />
            <ShinyText
              text="Database Member & Aktivitas"
              speed={4}
              className="text-[11px] font-medium text-[#d8ccff]"
            />
          </div>
          <BlurText
            as="h1"
            text="Pengguna Terdaftar"
            delay={45}
            className="mt-2.5 font-instrument-serif text-3xl text-[#fafafa] sm:text-4xl"
          />
          <p className="mt-1 text-sm text-neutral-400">
            Pantau jumlah member yang mendaftar, status verifikasi email, login
            aktif, riwayat pembelian, dan booking jadwal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            disabled={filtered.length === 0}
            onClick={exportCsv}
            className={`${RB_SECONDARY_BTN} h-9`}
          >
            <Download className="h-3.5 w-3.5 text-[#B19EEF]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Strip (dashboard-3) */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <span className="text-xs font-medium text-neutral-400">
              Total Member
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <CountUp
                to={stats.totalMembers}
                duration={0.8}
                className="font-instrument-serif text-3xl tabular-nums text-[#fafafa]"
              />
              <span className="font-mono text-[11px] text-emerald-300">
                +{stats.new7d} (7 hari)
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-neutral-500">
              +{stats.totalAdmins} akun Admin CMS
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-neutral-400">
              Member Aktif (30 Hari)
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <CountUp
                to={stats.active30dCount}
                duration={0.8}
                className="font-instrument-serif text-3xl tabular-nums text-emerald-300"
              />
              <span className="text-xs text-neutral-400">aktif</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-neutral-500">
              {stats.verifiedCount} email terverifikasi
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-neutral-400">
              Pembeli Terverifikasi
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <CountUp
                to={stats.buyersCount}
                duration={0.8}
                className="font-instrument-serif text-3xl tabular-nums text-[#B19EEF]"
              />
              <span className="font-mono text-[11px] text-[#B19EEF]">
                ({stats.buyerConvPct}%)
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-neutral-500">
              Punya minimal 1 order lunas
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-neutral-400">
              Belum Verifikasi Email
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <CountUp
                to={stats.unverifiedCount}
                duration={0.8}
                className="font-instrument-serif text-3xl tabular-nums text-amber-300"
              />
              <span className="text-xs text-neutral-400">akun</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-neutral-500">
              Menunggu klik konfirmasi email
            </p>
          </div>
        </div>
      </SpotlightCard>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Main Table Panel */}
      <section className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, email, HP, rating…"
                className="h-9 w-56 rounded-lg border border-white/[0.1] bg-[#0a0a0e] pl-8 pr-3 text-xs text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none sm:w-64"
              />
            </div>

            <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] p-0.5">
              {[
                { key: "members", label: "Semua Member", count: stats.totalMembers },
                { key: "active", label: "Aktif 30h", count: stats.active30dCount },
                { key: "buyers", label: "Pembeli", count: stats.buyersCount },
                { key: "unverified", label: "Belum Verifikasi", count: stats.unverifiedCount },
                { key: "admins", label: "Admin", count: stats.totalAdmins },
              ].map((t) => {
                const active = filter === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setFilter(t.key)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-[#1f1d2d] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                        : "text-neutral-400 hover:text-neutral-200"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="font-mono text-[10px] text-neutral-400">
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <span className="font-mono text-xs text-neutral-400">
            Menampilkan {filtered.length} akun
          </span>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  <th className="px-4 py-3 font-medium">Pengguna</th>
                  <th className="px-4 py-3 font-medium">WhatsApp</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Aktivitas</th>
                  <th className="px-4 py-3 font-medium text-right">
                    Total Belanja
                  </th>
                  <th className="px-4 py-3 font-medium">Terdaftar / Login</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-5">
                      <div className="space-y-2">
                        <div className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
                        <div className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
                        <div className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-10 text-center text-neutral-500"
                    >
                      Tidak ada pengguna yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const st = getUserStatusInfo(u);
                    const wa = cleanPhone(u.phone);
                    return (
                      <tr
                        key={u.user_id}
                        onClick={() => setSelected(u)}
                        className="cursor-pointer transition-colors hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-xs font-semibold uppercase text-[#d8ccff]">
                              {(u.full_name || u.email || "M")[0]}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[#fafafa]">
                                  {u.full_name}
                                </span>
                                {u.is_admin && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#e9e0ff]">
                                    <Shield className="h-2.5 w-2.5" /> Admin
                                  </span>
                                )}
                                {u.chess_rating && (
                                  <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
                                    <Award className="h-2.5 w-2.5 text-[#B19EEF]" />
                                    {u.chess_rating}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td
                          className="px-4 py-3.5 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {wa ? (
                            <a
                              href={`https://wa.me/${wa}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 font-mono text-[11px] text-emerald-200 hover:bg-emerald-400/20"
                            >
                              <MessageCircle className="h-3 w-3" />
                              {u.phone}
                            </a>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${st.cls}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                            {st.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2 font-mono text-[11px] text-neutral-300">
                            <span title="Total order (lunas)">
                              {u.orders_count || 0} order
                              {u.verified_orders_count > 0
                                ? ` (${u.verified_orders_count} lunas)`
                                : ""}
                            </span>
                            <span className="text-neutral-600">·</span>
                            <span>{u.bookings_count || 0} sesi</span>
                            {(u.reviews_count || 0) > 0 && (
                              <>
                                <span className="text-neutral-600">·</span>
                                <span className="text-amber-200">
                                  {u.reviews_count} ulasan
                                </span>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono font-semibold tabular-nums text-[#fafafa]">
                          {Number(u.total_spent) > 0 ? fmtRp(u.total_spent) : "—"}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="text-neutral-300">
                            Daftar: {fmtDate(u.created_at)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-neutral-500">
                            Login: {fmtDateTime(u.last_sign_in_at)}
                          </div>
                        </td>

                        <td
                          className="px-4 py-3.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelected(u)}
                            className={`${RB_SECONDARY_BTN} h-8 px-2.5`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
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

      {/* Slide-over Detail Drawer */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#111116] text-[#fafafa] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/15 text-base font-semibold uppercase text-[#e9e0ff]">
                    {(selected.full_name || selected.email || "M")[0]}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate font-instrument-serif text-2xl text-[#fafafa]">
                      {selected.full_name}
                    </h2>
                    <p className="truncate font-mono text-xs text-neutral-400">
                      {selected.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] bg-[#16161d] text-neutral-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {/* Summary Stats Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                      <ShoppingBag className="h-3.5 w-3.5 text-[#B19EEF]" />
                      Total Belanja Lunas
                    </div>
                    <p className="mt-1 font-instrument-serif text-2xl tabular-nums text-[#fafafa]">
                      {fmtRp(selected.total_spent)}
                    </p>
                    <p className="font-mono text-[10px] text-neutral-500">
                      {selected.verified_orders_count}/{selected.orders_count} order terverifikasi
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                      <CalendarDays className="h-3.5 w-3.5 text-emerald-300" />
                      Aktivitas Belajar
                    </div>
                    <p className="mt-1 font-instrument-serif text-2xl tabular-nums text-[#fafafa]">
                      {selected.bookings_count || 0} Sesi
                    </p>
                    <p className="font-mono text-[10px] text-neutral-500">
                      {selected.reviews_count || 0} testimoni ditulis
                    </p>
                  </div>
                </div>

                {/* Profile Information */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0e] divide-y divide-white/[0.06]">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <span className="text-neutral-400">Status Akun</span>
                    {(() => {
                      const st = getUserStatusInfo(selected);
                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${st.cls}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      );
                    })()}
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <span className="flex items-center gap-1.5 text-neutral-400">
                      <Mail className="h-3.5 w-3.5" /> Verifikasi Email
                    </span>
                    <span className="font-mono text-neutral-200">
                      {selected.email_confirmed_at
                        ? fmtDateTime(selected.email_confirmed_at)
                        : "Belum konfirmasi"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <span className="flex items-center gap-1.5 text-neutral-400">
                      <Clock className="h-3.5 w-3.5" /> Terdaftar Sejak
                    </span>
                    <span className="font-mono text-neutral-200">
                      {fmtDateTime(selected.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <span className="flex items-center gap-1.5 text-neutral-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Login Terakhir
                    </span>
                    <span className="font-mono text-neutral-200">
                      {fmtDateTime(selected.last_sign_in_at)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <span className="flex items-center gap-1.5 text-neutral-400">
                      <Award className="h-3.5 w-3.5" /> Rating Catur
                    </span>
                    <span className="font-mono text-neutral-200">
                      {selected.chess_rating || "Belum diisi"}
                    </span>
                  </div>

                  <div className="px-4 py-3 text-xs">
                    <span className="flex items-center gap-1.5 text-neutral-400">
                      <MapPin className="h-3.5 w-3.5" /> Alamat
                    </span>
                    <p className="mt-1 whitespace-pre-line text-neutral-200">
                      {selected.address || "Belum diisi"}
                    </p>
                  </div>
                </div>

                {/* Reset Password Member (Superadmin Only) */}
                {!selected.is_admin && (
                  <div className="space-y-3 rounded-xl border border-[#B19EEF]/25 bg-[#0a0a0e] p-4">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B19EEF]/35 bg-[#B19EEF]/15 text-[#d8ccff]">
                        <KeyRound className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium text-[#fafafa]">
                          Reset Password Member
                        </h3>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-400">
                          Akun tidak dihapus — seluruh riwayat belanja, e-book,
                          kuota kelas, jadwal, dan jurnal latihan tetap utuh.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleResetPassword} className="space-y-2.5">
                      <div className="relative">
                        <input
                          type={showResetPassword ? "text" : "password"}
                          value={resetPassword}
                          onChange={(e) => setResetPassword(e.target.value)}
                          placeholder="Ketik password baru (min. 6 karakter)"
                          minLength={6}
                          maxLength={72}
                          required
                          autoComplete="new-password"
                          className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#111116] pl-3 pr-9 font-mono text-xs text-[#fafafa] placeholder:font-sans placeholder:text-neutral-500 transition focus:border-[#B19EEF] focus:outline-none focus:ring-2 focus:ring-[#B19EEF]/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetPassword((v) => !v)}
                          aria-label={
                            showResetPassword
                              ? "Sembunyikan password"
                              : "Lihat password"
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-white"
                        >
                          {showResetPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResetPassword(generateTempPassword());
                            setShowResetPassword(true);
                            setResetError("");
                          }}
                          className={`${RB_SECONDARY_BTN} h-9 flex-1 sm:flex-none`}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#B19EEF]" />
                          <span>Generate Acak</span>
                        </button>
                        <button
                          type="submit"
                          disabled={resettingPassword || resetPassword.length < 6}
                          className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#B19EEF] px-3.5 text-xs font-semibold text-[#0a0a0a] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {resettingPassword ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="h-3.5 w-3.5" />
                          )}
                          <span>Simpan Password Baru</span>
                        </button>
                      </div>
                    </form>

                    {resetError && (
                      <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-[11px] leading-relaxed text-red-200">
                        {resetError}
                      </div>
                    )}

                    {resetSuccess && (
                      <div className="space-y-2.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3">
                        <div className="flex items-start gap-2 text-xs text-emerald-100">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          <div className="min-w-0">
                            <p className="font-medium">
                              Password berhasil direset &amp; akun aktif!
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-emerald-200/90">
                              Password baru:{" "}
                              <strong className="select-all text-white">
                                {resetSuccess.password}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopyResetMessage}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-black/30 px-2.5 text-[11px] font-medium text-[#fafafa] transition hover:bg-black/50"
                          >
                            {copiedResetMsg ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span>Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Salin Pesan</span>
                              </>
                            )}
                          </button>

                          {cleanPhone(resetSuccess.phone) && (
                            <a
                              href={`https://wa.me/${cleanPhone(resetSuccess.phone)}?text=${encodeURIComponent(buildResetWaMessage(resetSuccess))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-400/15 px-2.5 text-[11px] font-medium text-emerald-100 transition hover:bg-emerald-400/25"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>Kirim ke WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-5 py-3.5">
                {cleanPhone(selected.phone) ? (
                  <a
                    href={`https://wa.me/${cleanPhone(selected.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-400/15 px-3.5 text-xs font-medium text-emerald-100 hover:bg-emerald-400/25"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Hubungi WhatsApp</span>
                  </a>
                ) : (
                  <span className="text-xs text-neutral-500">
                    Nomor WhatsApp belum diisi
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className={`${RB_SECONDARY_BTN} h-9`}
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};

export default AdminUsers;
