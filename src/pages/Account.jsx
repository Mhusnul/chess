import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  History,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sparkles,
  Star,
  User,
  Video,
  X,
  XCircle,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import BlurText from "../components/reactbits/BlurText";
import ShinyText from "../components/reactbits/ShinyText";
import CountUp from "../components/reactbits/CountUp";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import ChessPieceMiniIcon from "../components/reactbits/ChessPieceMiniIcon";
import AnimatedContent from "../components/reactbits/AnimatedContent";
import ReviewModal from "../components/common/ReviewModal";
import TrainingJournalPanel from "../components/account/TrainingJournalPanel";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast.jsx";
import { supabase } from "../utils/supabase";
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatDateId,
  formatTimeShort,
  getMonthGrid,
  toIsoDate,
} from "../utils/calendarSync";

const spaNavigate = (href) => {
  if (window.location.pathname + window.location.search !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

const ORDER_STATUS = {
  pending: {
    label: "Menunggu Verifikasi",
    cls: "border-amber-400/35 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  paid: {
    label: "Dibayar (Terverifikasi)",
    cls: "border-sky-400/35 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-400",
  },
  completed: {
    label: "Selesai",
    cls: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
  cancelled: {
    label: "Dibatalkan",
    cls: "border-red-400/35 bg-red-400/10 text-red-200",
    dot: "bg-red-400",
  },
};

const BOOKING_STATUS = {
  scheduled: {
    label: "Terjadwal",
    cls: "border-[#B19EEF]/40 bg-[#B19EEF]/15 text-[#fafafa]",
  },
  completed: {
    label: "Selesai",
    cls: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
  },
  cancelled: {
    label: "Dibatalkan",
    cls: "border-white/10 bg-white/[0.04] text-neutral-400",
  },
};

const CHESSBOARD_CARD_BG = {
  backgroundImage:
    "conic-gradient(rgba(177, 158, 239, 0.14) 90deg, rgba(10, 10, 14, 0.25) 90deg 180deg, rgba(177, 158, 239, 0.14) 180deg 270deg, rgba(10, 10, 14, 0.25) 270deg)",
  backgroundSize: "34px 34px",
  maskImage:
    "linear-gradient(120deg, transparent 12%, rgba(0, 0, 0, 0.35) 55%, rgba(0, 0, 0, 0.88) 100%)",
  WebkitMaskImage:
    "linear-gradient(120deg, transparent 12%, rgba(0, 0, 0, 0.35) 55%, rgba(0, 0, 0, 0.88) 100%)",
};

// React Bits Pro dark-theme nested panel tokens aligned to Dziths Chess palette
const RB_PANEL =
  "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111116] text-[#fafafa]";
const RB_PANEL_HEAD =
  "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5";
const RB_PANEL_BODY =
  "mx-1.5 mb-1.5 flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#0a0a0e]";
const RB_PANEL_FOOT =
  "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5";
const RB_PRIMARY_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-3.5 text-xs font-semibold text-[#0a0a0a] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.45)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";
const RB_SECONDARY_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#16161d] px-3 text-xs font-medium text-[#fafafa] shadow-[0_1px_2px_rgba(0,0,0,0.35)] transition hover:border-white/25 hover:bg-[#1d1d26] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";
const RB_ACCENT_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-3 text-xs font-medium text-[#fafafa] transition hover:border-[#B19EEF]/65 hover:bg-[#B19EEF]/25 active:scale-[0.98]";
const RB_INPUT =
  "h-10 w-full rounded-lg border border-white/[0.12] bg-[#111116] px-3 text-sm text-[#fafafa] placeholder:text-neutral-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] transition hover:border-white/25 focus:border-[#B19EEF] focus:outline-none focus:ring-2 focus:ring-[#B19EEF]/20 disabled:cursor-not-allowed disabled:border-white/[0.06] disabled:bg-white/[0.02] disabled:text-neutral-500";

const formatRp = (n) =>
  Number(n) > 0 ? `Rp ${Number(n).toLocaleString("id-ID")}` : "Gratis";

const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const inferChessPiece = (title = "") => {
  const t = String(title).toLowerCase();
  if (t.includes("king")) return "king";
  if (t.includes("queen") || t.includes("exclusive")) return "queen";
  if (t.includes("bishop") || t.includes("pro")) return "bishop";
  if (t.includes("rook") || t.includes("intermediate")) return "rook";
  return "pawn";
};

const getDateBadgeParts = (isoDateStr) => {
  if (!isoDateStr) return { weekday: "—", day: "--", month: "—" };
  const date = new Date(`${isoDateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return { weekday: "—", day: "--", month: "—" };
  }
  const weekday = date
    .toLocaleDateString("id-ID", { weekday: "short" })
    .replace(/\./g, "")
    .slice(0, 3)
    .toUpperCase();
  const day = String(date.getDate()).padStart(2, "0");
  const month = date
    .toLocaleDateString("id-ID", { month: "short" })
    .replace(/\./g, "")
    .slice(0, 3)
    .toUpperCase();
  return { weekday, day, month };
};

const resolveEbookInfo = (item, bookMetaById) => {
  const meta = item.item_id ? bookMetaById[item.item_id] : null;
  const resolvedFilePath = item.ebook_file_path || meta?.ebook_file_path || "";
  const cleanTitle = (item.title || "ebook").replace(/[^\w\s.-]+/g, "").trim();
  const resolvedFileName =
    item.ebook_file_name ||
    meta?.ebook_file_name ||
    `${cleanTitle || "ebook"}.pdf`;
  const resolvedExternalUrl = /^https?:\/\//i.test(item.ebook_external_url || "")
    ? item.ebook_external_url
    : "";
  return {
    meta,
    resolvedFilePath,
    resolvedFileName,
    resolvedExternalUrl,
    hasEbook: Boolean(resolvedFilePath || resolvedExternalUrl),
  };
};

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const TAB_KEYS = ["packages", "schedule", "journal", "orders", "profile"];

export default function Account() {
  const {
    user,
    profile,
    isAdminUser,
    loading: authLoading,
    refreshProfile,
    signOut,
  } = useAuth();
  const { showToast, ToastComponent } = useToast();

  const [tab, setTab] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (TAB_KEYS.includes(p)) return p;
    } catch {
      // ignore
    }
    return "packages";
  });

  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [journals, setJournals] = useState([]);
  const [highlightJournalId, setHighlightJournalId] = useState(null);
  const [myReviewsByOrderItemId, setMyReviewsByOrderItemId] = useState({});
  const [reviewTarget, setReviewTarget] = useState(null);
  const [bookMetaById, setBookMetaById] = useState({});
  const [busyEbookKey, setBusyEbookKey] = useState(null);
  const [pdfViewer, setPdfViewer] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  // Coach schedule calendar state
  const todayStr = useMemo(() => toIsoDate(new Date()), []);
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(() => toIsoDate(new Date()));
  const [monthSlots, setMonthSlots] = useState([]);
  const [bookedSlotIds, setBookedSlotIds] = useState(new Set());
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingBusySlotId, setBookingBusySlotId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
    address: "",
    chess_rating: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // UI enhancement states
  const [hoveredPkgId, setHoveredPkgId] = useState(null);
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const calendarSectionRef = useRef(null);

  useEffect(() => {
    if (!authLoading && !user) {
      spaNavigate("/login?redirect=/account");
    }
  }, [authLoading, user]);

  const savedProfileSnapshot = useMemo(
    () => ({
      full_name: profile?.full_name || user?.user_metadata?.full_name || "",
      phone: profile?.phone || user?.user_metadata?.phone || "",
      address: profile?.address || "",
      chess_rating: profile?.chess_rating || "",
    }),
    [profile, user],
  );

  useEffect(() => {
    if (profile || user) {
      setProfileForm(savedProfileSnapshot);
    }
  }, [profile, user, savedProfileSnapshot]);

  const isProfileDirty = useMemo(
    () =>
      profileForm.full_name !== savedProfileSnapshot.full_name ||
      profileForm.phone !== savedProfileSnapshot.phone ||
      profileForm.address !== savedProfileSnapshot.address ||
      profileForm.chess_rating !== savedProfileSnapshot.chess_rating,
    [profileForm, savedProfileSnapshot],
  );

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    const [
      { data: orderRows },
      { data: bookingRows },
      { data: reviewRows },
      { data: journalRows },
    ] = await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("class_bookings")
        .select("*, coach_slots(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("product_reviews")
        .select("*")
        .eq("user_id", user.id),
      supabase
        .from("training_journals")
        .select("*")
        .eq("user_id", user.id)
        .order("session_date", { ascending: false })
        .order("id", { ascending: false }),
    ]);
    const fetchedOrders = orderRows || [];
    setOrders(fetchedOrders);
    setBookings(bookingRows || []);
    setJournals(journalRows || []);
    const revMap = {};
    for (const r of reviewRows || []) {
      revMap[r.order_item_id] = r;
    }
    setMyReviewsByOrderItemId(revMap);

    const bookIds = [
      ...new Set(
        fetchedOrders.flatMap((o) =>
          (o.order_items || [])
            .filter((it) => it.item_type === "book" && it.item_id)
            .map((it) => it.item_id),
        ),
      ),
    ];
    if (bookIds.length > 0) {
      const { data: metaRows } = await supabase
        .from("books")
        .select("id, cover, category, bahasa, ebook_file_path, ebook_file_name")
        .in("id", bookIds);
      const map = {};
      for (const b of metaRows || []) map[b.id] = b;
      setBookMetaById(map);
    } else {
      setBookMetaById({});
    }

    setLoadingData(false);
  }, [user]);

  const loadMonthAvailability = useCallback(async () => {
    setLoadingSlots(true);
    const first = new Date(calMonth.year, calMonth.month, 1);
    const last = new Date(calMonth.year, calMonth.month + 1, 0);
    const fromDate = toIsoDate(first);
    const toDate = toIsoDate(last);

    const [{ data: slotRows }, { data: bookedRows }] = await Promise.all([
      supabase
        .from("coach_slots")
        .select("*")
        .eq("is_blocked", false)
        .gte("slot_date", fromDate)
        .lte("slot_date", toDate)
        .order("slot_date", { ascending: true })
        .order("start_time", { ascending: true }),
      supabase.rpc("get_booked_slot_ids", {
        p_from: fromDate,
        p_to: toDate,
      }),
    ]);

    setMonthSlots(slotRows || []);
    setBookedSlotIds(new Set((bookedRows || []).map((r) => r.slot_id)));
    setLoadingSlots(false);
  }, [calMonth]);

  useEffect(() => {
    if (user) {
      loadAccountData();
    }
  }, [user, loadAccountData]);

  useEffect(() => {
    if (user) {
      loadMonthAvailability();
    }
  }, [user, loadMonthAvailability]);

  const verifiedCoursePackages = useMemo(() => {
    const out = [];
    for (const order of orders) {
      if (order.status !== "paid" && order.status !== "completed") continue;
      for (const item of order.order_items || []) {
        if (item.item_type !== "course") continue;
        const bonusSessions = Number(item.bonus_sessions) || 0;
        const totalSessions = (Number(item.quantity) || 0) + bonusSessions;
        const used = bookings.filter(
          (b) => b.order_item_id === item.id && b.status !== "cancelled",
        ).length;
        const remaining = Math.max(0, totalSessions - used);
        out.push({
          ...item,
          bonus_sessions: bonusSessions,
          totalSessions,
          order_code: order.order_code,
          order_status: order.status,
          order_created_at: order.created_at,
          used,
          remaining,
        });
      }
    }
    return out;
  }, [orders, bookings]);

  const verifiedBooks = useMemo(() => {
    const out = [];
    for (const order of orders) {
      if (order.status !== "paid" && order.status !== "completed") continue;
      for (const item of order.order_items || []) {
        if (item.item_type !== "book") continue;
        const resolved = resolveEbookInfo(item, bookMetaById);
        out.push({
          ...item,
          order_code: order.order_code,
          order_status: order.status,
          order_created_at: order.created_at,
          ...resolved,
        });
      }
    }
    return out;
  }, [orders, bookMetaById]);

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === "pending").length,
    [orders],
  );

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (orderStatusFilter !== "all" && ord.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      const matchCode = (ord.order_code || "").toLowerCase().includes(q);
      const matchItem = (ord.order_items || []).some((it) =>
        (it.title || "").toLowerCase().includes(q),
      );
      return matchCode || matchItem;
    });
  }, [orders, orderQuery, orderStatusFilter]);

  const bookablePackages = useMemo(
    () => verifiedCoursePackages.filter((pkg) => pkg.remaining > 0),
    [verifiedCoursePackages],
  );

  useEffect(() => {
    if (bookablePackages.length > 0) {
      const stillValid = bookablePackages.some(
        (p) => String(p.id) === String(selectedOrderItemId),
      );
      if (!stillValid) {
        setSelectedOrderItemId(String(bookablePackages[0].id));
      }
    } else {
      setSelectedOrderItemId("");
    }
  }, [bookablePackages, selectedOrderItemId]);

  const myBookingBySlotId = useMemo(() => {
    const map = new Map();
    for (const b of bookings) {
      if (b.status !== "cancelled") map.set(b.slot_id, b);
    }
    return map;
  }, [bookings]);

  const slotsByDate = useMemo(() => {
    const map = {};
    for (const s of monthSlots) {
      if (!map[s.slot_date]) map[s.slot_date] = [];
      map[s.slot_date].push(s);
    }
    return map;
  }, [monthSlots]);

  const monthCells = useMemo(
    () => getMonthGrid(calMonth.year, calMonth.month),
    [calMonth],
  );

  const monthLabel = useMemo(() => {
    const d = new Date(calMonth.year, calMonth.month, 1);
    return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  }, [calMonth]);

  const daySlots = useMemo(
    () => slotsByDate[selectedDate] || [],
    [slotsByDate, selectedDate],
  );

  const dayOpenCount = useMemo(
    () =>
      daySlots.filter(
        (s) => !bookedSlotIds.has(s.id) && s.slot_date >= todayStr,
      ).length,
    [daySlots, bookedSlotIds, todayStr],
  );

  const handleBookSlot = async (slotId) => {
    if (!selectedOrderItemId) {
      showToast(
        "Pilih paket kelas yang aktif (terverifikasi admin) terlebih dahulu.",
        "error",
      );
      return;
    }
    setBookingBusySlotId(slotId);
    const { error } = await supabase.rpc("book_coach_slot", {
      p_slot_id: slotId,
      p_order_item_id: Number(selectedOrderItemId),
      p_notes: bookingNotes.trim(),
    });
    setBookingBusySlotId(null);
    if (error) {
      showToast(error.message || "Gagal booking jadwal.", "error");
      return;
    }
    setBookingNotes("");
    showToast("Jadwal kelas berhasil dibooking!", "success");
    await Promise.all([loadAccountData(), loadMonthAvailability()]);
  };

  const handleCancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    const { error } = await supabase.rpc("cancel_my_booking", {
      p_booking_id: bookingId,
    });
    setCancellingId(null);
    if (error) {
      showToast(error.message || "Gagal membatalkan jadwal.", "error");
      return;
    }
    showToast("Jadwal dibatalkan. Kuota pertemuan dikembalikan.", "info");
    await Promise.all([loadAccountData(), loadMonthAvailability()]);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase.from("profiles").upsert(
      {
        user_id: user.id,
        full_name: profileForm.full_name.trim(),
        email: user.email || "",
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
        chess_rating: profileForm.chess_rating.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    setSavingProfile(false);
    if (error) {
      showToast("Gagal menyimpan profil: " + error.message, "error");
      return;
    }
    await refreshProfile();
    showToast("Profil berhasil diperbarui!", "success");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("Password baru minimal 6 karakter.", "error");
      return;
    }
    if (newPassword.length > 72) {
      showToast("Password baru maksimal 72 karakter.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Konfirmasi password tidak cocok.", "error");
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setSavingPassword(false);
    if (error) {
      showToast("Gagal mengganti password: " + error.message, "error");
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password berhasil diperbarui!", "success");
  };

  useEffect(() => {
    if (!pdfViewer) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setPdfViewer(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pdfViewer]);

  const handleOpenEbook = async (bk) => {
    const info =
      bk.resolvedFilePath !== undefined
        ? bk
        : { ...bk, ...resolveEbookInfo(bk, bookMetaById) };

    if (info.resolvedFilePath) {
      const actionKey = `open-${info.id}`;
      setBusyEbookKey(actionKey);
      const [{ data: viewData, error: viewErr }, { data: dlData }] =
        await Promise.all([
          supabase.storage
            .from("ebook-files")
            .createSignedUrl(info.resolvedFilePath, 3600),
          supabase.storage
            .from("ebook-files")
            .createSignedUrl(info.resolvedFilePath, 3600, {
              download: info.resolvedFileName,
            }),
        ]);
      setBusyEbookKey(null);
      if (viewErr || !viewData?.signedUrl) {
        showToast(
          "Gagal membuka PDF e-book: " +
            (viewErr?.message || "Akses file belum tersedia."),
          "error",
        );
        return;
      }
      setPdfViewer({
        title: info.title,
        fileName: info.resolvedFileName,
        url: viewData.signedUrl,
        downloadUrl: dlData?.signedUrl || viewData.signedUrl,
      });
      return;
    }

    if (info.resolvedExternalUrl) {
      window.open(info.resolvedExternalUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleDownloadEbook = async (bk) => {
    const info =
      bk.resolvedFilePath !== undefined
        ? bk
        : { ...bk, ...resolveEbookInfo(bk, bookMetaById) };

    if (info.resolvedFilePath) {
      const actionKey = `dl-${info.id}`;
      setBusyEbookKey(actionKey);
      const { data, error } = await supabase.storage
        .from("ebook-files")
        .createSignedUrl(info.resolvedFilePath, 3600, {
          download: info.resolvedFileName,
        });
      setBusyEbookKey(null);
      if (error || !data?.signedUrl) {
        showToast(
          "Gagal mengunduh PDF e-book: " +
            (error?.message || "Akses file belum tersedia."),
          "error",
        );
        return;
      }
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = info.resolvedFileName || "ebook.pdf";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }

    if (info.resolvedExternalUrl) {
      window.open(info.resolvedExternalUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    spaNavigate("/");
  };

  const handleTabKeyDown = (e) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const tabs = Array.from(
      e.currentTarget.querySelectorAll('[role="tab"]'),
    );
    const idx = tabs.indexOf(e.target);
    if (idx < 0) return;
    e.preventDefault();
    let next = idx;
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else if (e.key === "ArrowLeft")
      next = idx === 0 ? tabs.length - 1 : idx - 1;
    else if (e.key === "ArrowRight")
      next = idx === tabs.length - 1 ? 0 : idx + 1;
    tabs[next]?.focus();
    tabs[next]?.click();
  };

  const journalByBookingId = useMemo(() => {
    const map = {};
    for (const j of journals) {
      if (j.booking_id != null) map[j.booking_id] = j;
    }
    return map;
  }, [journals]);

  if (authLoading || (!user && authLoading === false)) {
    return (
      <div className="font-jakarta flex min-h-screen flex-col bg-[#0a0a0a] text-[#fafafa]">
        <ModernNav />
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#B19EEF]" />
        </div>
        <Footer />
      </div>
    );
  }

  const displayName =
    profileForm.full_name || user?.email?.split("@")[0] || "Member Dziths";
  const totalQuotaRemaining = verifiedCoursePackages.reduce(
    (s, p) => s + p.remaining,
    0,
  );
  const upcomingCount = bookings.filter((b) => b.status === "scheduled").length;

  const openLinkedJournal = (journalId) => {
    setHighlightJournalId(journalId);
    setTab("journal");
    setTimeout(() => {
      document
        .getElementById(`journal-entry-${journalId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
  };

  const navTabs = [
    {
      key: "packages",
      label: "Paket Saya",
      icon: GraduationCap,
      badge: verifiedCoursePackages.length + verifiedBooks.length,
    },
    {
      key: "schedule",
      label: "Jadwal & Booking",
      icon: CalendarIcon,
      badge: upcomingCount,
    },
    {
      key: "journal",
      label: "Jurnal Latihan",
      icon: ClipboardList,
      badge: journals.length,
    },
    {
      key: "orders",
      label: "Riwayat Pembelian",
      icon: History,
      badge: orders.length,
    },
    {
      key: "profile",
      label: "Profil Saya",
      icon: User,
    },
  ];

  const scheduledBookingsWithSlots = bookings.filter(
    (b) => b.status === "scheduled" && b.coach_slots,
  );

  return (
    <div className="font-jakarta flex min-h-screen w-full flex-col bg-[#0a0a0a] text-[#fafafa] [overflow-x:clip]">
      <ModernNav />
      <ToastComponent />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-28 pb-24 sm:px-6 lg:px-8">
        {/* Account Hero Header — React Bits SpotlightCard + BlurText + ShinyText + CountUp + ChessPiece3D */}
        <SpotlightCard
          spotlightColor="rgba(177, 158, 239, 0.16)"
          className="rounded-2xl border-white/[0.09] bg-[#101016]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-50"
            style={CHESSBOARD_CARD_BG}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, #B19EEF 50%, transparent 100%)",
            }}
          />

          <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-5">
              <div className="hidden h-20 w-20 shrink-0 sm:block">
                <ChessPiece3D
                  piece="king"
                  speed={0.4}
                  cursorInteraction={true}
                  dragToSpin={false}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/10 px-3 py-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]" />
                  <ShinyText
                    text="Akun Member Dziths Chess"
                    speed={4}
                    className="text-[11px] font-medium text-[#d8ccff]"
                  />
                  {profileForm.chess_rating && (
                    <span className="font-mono text-[11px] text-[#B19EEF]">
                      · Rating {profileForm.chess_rating}
                    </span>
                  )}
                </div>

                <BlurText
                  as="h1"
                  text={displayName}
                  delay={55}
                  className="mt-2 font-instrument-serif text-3xl text-[#fafafa] sm:text-4xl"
                />

                <p className="mt-1 truncate text-sm text-[#a3a3a3]">
                  {user?.email}
                  {profileForm.phone ? ` · ${profileForm.phone}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isAdminUser && (
                <button
                  type="button"
                  onClick={() => spaNavigate("/admin")}
                  className={`${RB_ACCENT_BTN} h-9 px-3.5`}
                >
                  <Shield className="h-3.5 w-3.5 text-[#B19EEF]" />
                  <span>Admin CMS</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className={`${RB_SECONDARY_BTN} h-9 px-3.5`}
              >
                <LogOut className="h-3.5 w-3.5 text-neutral-400" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {/* React Bits Pro dashboard-3 style Ruled Stat Strip */}
          <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] border-t border-white/[0.07] bg-black/35 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="flex flex-col gap-1 px-5 py-3.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Sisa Kuota
              </span>
              <div className="flex items-baseline gap-1.5">
                <CountUp
                  to={totalQuotaRemaining}
                  duration={0.9}
                  className="font-instrument-serif text-2xl tabular-nums text-[#fafafa] sm:text-3xl"
                />
                <span className="text-xs text-neutral-400">sesi</span>
              </div>
            </div>

            <div className="flex flex-col gap-1 px-5 py-3.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Terjadwal
              </span>
              <div className="flex items-baseline gap-1.5">
                <CountUp
                  to={upcomingCount}
                  duration={0.9}
                  className="font-instrument-serif text-2xl tabular-nums text-[#B19EEF] sm:text-3xl"
                />
                <span className="text-xs text-neutral-400">sesi</span>
              </div>
            </div>

            <div className="flex flex-col gap-1 px-5 py-3.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Paket & E-Book
              </span>
              <div className="flex items-baseline gap-1.5">
                <CountUp
                  to={verifiedCoursePackages.length + verifiedBooks.length}
                  duration={0.9}
                  className="font-instrument-serif text-2xl tabular-nums text-[#fafafa] sm:text-3xl"
                />
                <span className="text-xs text-neutral-400">aktif</span>
              </div>
            </div>

            <div className="flex flex-col gap-1 px-5 py-3.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Total Pesanan
              </span>
              <div className="flex items-baseline gap-1.5">
                <CountUp
                  to={orders.length}
                  duration={0.9}
                  className="font-instrument-serif text-2xl tabular-nums text-[#fafafa] sm:text-3xl"
                />
                <span className="text-xs text-neutral-400">order</span>
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* React Bits Pro Segmented Tabs (filtering-7 architecture + Framer Motion Spring layoutId) */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Navigasi Akun"
            onKeyDown={handleTabKeyDown}
            className="inline-flex w-full max-w-full items-stretch gap-1 overflow-x-auto rounded-xl border border-white/[0.09] bg-[#111116] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:w-fit"
          >
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTab(item.key)}
                  className={`relative z-0 flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B19EEF] ${
                    active
                      ? "text-[#fafafa]"
                      : "text-neutral-400 hover:bg-white/[0.04] hover:text-neutral-100"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="account-active-tab"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 36,
                      }}
                      className="pointer-events-none absolute inset-0 -z-10 rounded-lg border border-[#B19EEF]/40 bg-gradient-to-b from-[#232033] to-[#171622] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_18px_-6px_rgba(177,158,239,0.45)]"
                    >
                      <span className="pointer-events-none absolute inset-x-3 -bottom-px h-[1.5px] bg-gradient-to-r from-transparent via-[#B19EEF] to-transparent" />
                    </motion.span>
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active ? "text-[#B19EEF]" : "text-neutral-500"
                    }`}
                  />
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                        active
                          ? "border border-[#B19EEF]/30 bg-[#B19EEF]/20 text-[#e9e0ff]"
                          : "bg-white/[0.06] text-neutral-400"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex sm:items-center sm:gap-2">
            {tab === "packages" && (
              <button
                type="button"
                onClick={() => spaNavigate("/class")}
                className={`${RB_SECONDARY_BTN} h-9`}
              >
                <span>Tambah Kelas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {tab === "schedule" && (
              <button
                type="button"
                onClick={() =>
                  calendarSectionRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  })
                }
                className={`${RB_SECONDARY_BTN} h-9`}
              >
                <CalendarIcon className="h-3.5 w-3.5 text-[#B19EEF]" />
                <span>Booking Sesi</span>
              </button>
            )}
            {tab === "orders" && (
              <button
                type="button"
                onClick={() => spaNavigate("/book")}
                className={`${RB_SECONDARY_BTN} h-9`}
              >
                <BookOpen className="h-3.5 w-3.5 text-[#B19EEF]" />
                <span>Belanja Buku</span>
              </button>
            )}
          </div>
        </div>

        {/* Pending Verification Notice */}
        {pendingOrdersCount > 0 &&
          (tab === "packages" || tab === "schedule") && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] p-4 text-sm text-amber-100 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <p className="font-semibold">
                    {pendingOrdersCount} pesanan menunggu verifikasi Admin CMS
                  </p>
                  <p className="text-xs text-amber-200/80">
                    Setiap pembelian diverifikasi terlebih dahulu di CMS oleh
                    admin. Setelah status menjadi{" "}
                    <strong>Dibayar / Selesai</strong>, kuota booking jadwal dan
                    paket kamu akan otomatis aktif.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTab("orders")}
                className={`${RB_SECONDARY_BTN} h-8 border-amber-300/35 bg-amber-300/15 text-amber-100 hover:bg-amber-300/25`}
              >
                <span>Cek Riwayat Order</span>
              </button>
            </div>
          )}

        {/* Animated Tab Content Panels */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6"
          >
            {/* TAB 1: PAKET SAYA */}
            {tab === "packages" && (
              <div className="space-y-8">
                <AnimatedContent distance={16} duration={0.35}>
                  <section>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-instrument-serif text-3xl text-[#fafafa]">
                          Paket Kelas Aktif
                        </h2>
                        <p className="text-sm text-[#a3a3a3]">
                          Paket kelas dari pesanan yang sudah terverifikasi
                          admin.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => spaNavigate("/class")}
                        className={`${RB_SECONDARY_BTN} h-9 sm:hidden`}
                      >
                        <span>Tambah Kelas</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {loadingData ? (
                      <div className="h-40 animate-pulse rounded-2xl border border-white/[0.08] bg-[#111116]" />
                    ) : verifiedCoursePackages.length === 0 ? (
                      <div className={`${RB_PANEL} p-1`}>
                        <div className={`${RB_PANEL_BODY} p-8 text-center`}>
                          <GraduationCap className="mx-auto mb-3 h-9 w-9 text-neutral-500" />
                          <p className="font-instrument-serif text-2xl text-[#fafafa]">
                            Belum ada paket kelas aktif
                          </p>
                          <p className="mx-auto mt-1 max-w-md text-sm text-[#a3a3a3]">
                            Beli kelas di halaman Kelas dan tunggu konfirmasi
                            admin agar bisa memilih jadwal latihan.
                          </p>
                          <div className="mt-5">
                            <button
                              type="button"
                              onClick={() => spaNavigate("/class")}
                              className={`${RB_PRIMARY_BTN} h-9 px-4`}
                            >
                              <span>Lihat Paket Kelas</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {verifiedCoursePackages.map((pkg) => {
                          const totalSessions =
                            pkg.totalSessions || pkg.quantity || 0;
                          const pct =
                            totalSessions > 0
                              ? Math.min(
                                  100,
                                  Math.round((pkg.used / totalSessions) * 100),
                                )
                              : 0;
                          const piece = inferChessPiece(pkg.title);
                          const existingReview = myReviewsByOrderItemId[pkg.id];

                          return (
                            <SpotlightCard
                              key={pkg.id}
                              spotlightColor="rgba(177, 158, 239, 0.16)"
                              onMouseEnter={() => setHoveredPkgId(pkg.id)}
                              onMouseLeave={() => setHoveredPkgId(null)}
                              className="flex flex-col justify-between rounded-2xl border-white/[0.09] bg-[#111116] p-5 sm:p-6"
                            >
                              <div className="relative z-10">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-center gap-3.5">
                                    <div className="h-14 w-14 shrink-0">
                                      <ChessPieceMiniIcon
                                        piece={piece}
                                        hovered={hoveredPkgId === pkg.id}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <span className="inline-block rounded-md border border-[#B19EEF]/25 bg-[#B19EEF]/10 px-2 py-0.5 font-mono text-[11px] text-[#d8ccff]">
                                        {pkg.order_code}
                                      </span>
                                      <h3 className="mt-1.5 truncate font-instrument-serif text-2xl capitalize text-[#fafafa]">
                                        {pkg.title}
                                      </h3>
                                    </div>
                                  </div>

                                  <span
                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                      pkg.remaining > 0
                                        ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
                                        : "border-white/10 bg-white/[0.05] text-neutral-400"
                                    }`}
                                  >
                                    {pkg.remaining > 0
                                      ? `Sisa ${pkg.remaining}/${totalSessions} sesi`
                                      : "Terjadwal penuh"}
                                  </span>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                  {pkg.bonus_sessions > 0 && (
                                    <div className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                                      <Sparkles className="h-3 w-3" />
                                      <span>
                                        +{pkg.bonus_sessions} sesi bonus gratis
                                      </span>
                                    </div>
                                  )}
                                  {existingReview && (
                                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                      <span>
                                        Dinilai {existingReview.rating}/5
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="mt-5 space-y-2">
                                  <div className="flex items-center justify-between text-xs text-neutral-400">
                                    <span>
                                      Terpakai{" "}
                                      <strong className="font-mono text-neutral-200">
                                        {pkg.used}
                                      </strong>{" "}
                                      dari{" "}
                                      <strong className="font-mono text-neutral-200">
                                        {totalSessions}
                                      </strong>{" "}
                                      pertemuan
                                    </span>
                                    <span className="font-mono tabular-nums text-[#B19EEF]">
                                      {pct}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-[#7e64e6] to-[#B19EEF] transition-[width] duration-300"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <p className="text-[11px] text-neutral-500">
                                    Terverifikasi ·{" "}
                                    {fmtDateTime(pkg.order_created_at)}
                                  </p>
                                </div>
                              </div>

                              <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
                                <span className="text-xs text-neutral-400">
                                  {pkg.remaining > 0
                                    ? "Siap dijadwalkan dengan Coach"
                                    : "Semua kuota sudah terbooking"}
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewTarget({
                                        order_item_id: pkg.id,
                                        item_type: "course",
                                        title: pkg.title,
                                        order_code: pkg.order_code,
                                        existingReview,
                                      })
                                    }
                                    className={`${RB_SECONDARY_BTN} h-9`}
                                  >
                                    <Star
                                      className={`h-3.5 w-3.5 ${
                                        existingReview
                                          ? "fill-amber-400 text-amber-400"
                                          : "text-neutral-400"
                                      }`}
                                    />
                                    <span>
                                      {existingReview
                                        ? "Edit Testimoni"
                                        : "Beri Testimoni"}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (pkg.remaining > 0) {
                                        setSelectedOrderItemId(String(pkg.id));
                                      }
                                      setTab("schedule");
                                    }}
                                    className={`${
                                      pkg.remaining > 0
                                        ? RB_PRIMARY_BTN
                                        : RB_SECONDARY_BTN
                                    } h-9`}
                                  >
                                    <CalendarIcon className="h-3.5 w-3.5" />
                                    <span>
                                      {pkg.remaining > 0
                                        ? "Pilih Jadwal"
                                        : "Lihat Jadwal"}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            </SpotlightCard>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </AnimatedContent>

                {/* Koleksi E-Book Saya — React Bits Pro Nested Panel + Ruled Rows */}
                <AnimatedContent distance={16} duration={0.35} delay={0.05}>
                  <section className={RB_PANEL}>
                    <div className={RB_PANEL_HEAD}>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-sm font-medium text-[#fafafa]">
                          Koleksi E-Book Saya
                        </h2>
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-white/[0.07] px-1.5 font-mono text-[11px] tabular-nums text-neutral-300">
                          {verifiedBooks.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => spaNavigate("/book")}
                        className={`${RB_SECONDARY_BTN} h-8`}
                      >
                        <span>Jelajahi E-Book</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className={RB_PANEL_BODY}>
                      {verifiedBooks.length === 0 ? (
                        <div className="px-6 py-8 text-center text-sm text-[#a3a3a3]">
                          Belum ada e-book terverifikasi. Beli e-book di katalog
                          Book untuk melihat koleksimu di sini.
                        </div>
                      ) : (
                        <div className="divide-y divide-white/[0.06]">
                          {verifiedBooks.map((bk) => {
                            const isOpening = busyEbookKey === `open-${bk.id}`;
                            const isDownloading = busyEbookKey === `dl-${bk.id}`;
                            const existingReview = myReviewsByOrderItemId[bk.id];
                            return (
                              <div
                                key={bk.id}
                                className="flex flex-col justify-between gap-4 px-4 py-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:px-5"
                              >
                                <div className="flex min-w-0 items-center gap-3.5">
                                  {bk.meta?.cover ? (
                                    <img
                                      src={bk.meta.cover}
                                      alt={bk.title}
                                      className="h-16 w-12 shrink-0 rounded-lg border border-white/10 object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg border border-[#B19EEF]/25 bg-[#B19EEF]/10 text-[#B19EEF]">
                                      <BookOpen className="h-5 w-5" />
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="truncate text-sm font-semibold text-[#fafafa]">
                                        {bk.title}
                                      </h3>
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                          bk.hasEbook
                                            ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
                                            : "border-amber-400/30 bg-amber-400/10 text-amber-200"
                                        }`}
                                      >
                                        <FileText className="h-2.5 w-2.5" />
                                        {bk.hasEbook
                                          ? "PDF Siap Dibaca"
                                          : "Menunggu PDF dari Admin"}
                                      </span>
                                      {existingReview && (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                                          {existingReview.rating}/5
                                        </span>
                                      )}
                                    </div>

                                    <p className="mt-1 text-xs text-neutral-400">
                                      <span className="font-mono text-[#B19EEF]">
                                        {bk.order_code}
                                      </span>
                                      {bk.meta?.category
                                        ? ` · ${bk.meta.category}`
                                        : ""}
                                      {bk.meta?.bahasa
                                        ? ` · ${bk.meta.bahasa}`
                                        : ""}
                                      {" · "}
                                      {bk.quantity} buku ·{" "}
                                      {formatRp(bk.subtotal)}
                                    </p>

                                    {bk.resolvedFilePath && (
                                      <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-500">
                                        File: {bk.resolvedFileName}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                                  {bk.resolvedFilePath ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={isOpening}
                                        onClick={() => handleOpenEbook(bk)}
                                        className={`${RB_ACCENT_BTN} h-8`}
                                      >
                                        {isOpening ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <Eye className="h-3.5 w-3.5 text-[#B19EEF]" />
                                        )}
                                        <span>Baca PDF</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isDownloading}
                                        onClick={() => handleDownloadEbook(bk)}
                                        className={`${RB_PRIMARY_BTN} h-8`}
                                      >
                                        {isDownloading ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <Download className="h-3.5 w-3.5" />
                                        )}
                                        <span>Download</span>
                                      </button>
                                    </>
                                  ) : bk.resolvedExternalUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEbook(bk)}
                                      className={`${RB_PRIMARY_BTN} h-8`}
                                    >
                                      <span>Buka E-Book</span>
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </button>
                                  ) : (
                                    <span className="text-[11px] text-neutral-500">
                                      Admin sedang menyiapkan PDF
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewTarget({
                                        order_item_id: bk.id,
                                        item_type: "book",
                                        title: bk.title,
                                        order_code: bk.order_code,
                                        existingReview,
                                      })
                                    }
                                    className={`${RB_SECONDARY_BTN} h-8`}
                                  >
                                    <Star
                                      className={`h-3.5 w-3.5 ${
                                        existingReview
                                          ? "fill-amber-400 text-amber-400"
                                          : "text-neutral-400"
                                      }`}
                                    />
                                    <span>
                                      {existingReview
                                        ? "Edit Testimoni"
                                        : "Beri Testimoni"}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                </AnimatedContent>
              </div>
            )}

            {/* TAB 2: JADWAL & BOOKING — React Bits Pro scheduling-1 Architecture */}
            {tab === "schedule" && (
              <div className="space-y-8">
                {/* Coach Availability Calendar — React Bits Pro scheduling-1 Split Layout */}
                <section ref={calendarSectionRef} className={RB_PANEL}>
                  <div className={RB_PANEL_HEAD}>
                    <div>
                      <h2 className="text-sm font-medium text-[#fafafa]">
                        Kalender Ketersediaan Pelatih
                      </h2>
                      <p className="text-xs text-neutral-400">
                        Lihat jadwal kosong Coach CM Dziths dan pesan sesi
                        pertemuanmu.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="hidden items-center gap-3 text-[11px] text-neutral-400 md:flex">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          Tersedia
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#B19EEF]" />
                          Dipilih
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-neutral-600" />
                          Penuh
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Bulan sebelumnya"
                          onClick={() =>
                            setCalMonth((m) =>
                              m.month === 0
                                ? { year: m.year - 1, month: 11 }
                                : { year: m.year, month: m.month - 1 },
                            )
                          }
                          className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            setCalMonth({
                              year: now.getFullYear(),
                              month: now.getMonth(),
                            });
                            setSelectedDate(toIsoDate(now));
                          }}
                          className={`${RB_SECONDARY_BTN} h-8`}
                        >
                          Hari Ini
                        </button>
                        <button
                          type="button"
                          aria-label="Bulan berikutnya"
                          onClick={() =>
                            setCalMonth((m) =>
                              m.month === 11
                                ? { year: m.year + 1, month: 0 }
                                : { year: m.year, month: m.month + 1 },
                            )
                          }
                          className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Top Booking Context Bar */}
                  <div className="mx-1.5 mb-1.5 rounded-xl border border-white/[0.07] bg-[#14141b] p-3.5 sm:p-4">
                    {bookablePackages.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                            Paket kelas yang digunakan untuk booking
                          </label>
                          <select
                            value={selectedOrderItemId}
                            onChange={(e) =>
                              setSelectedOrderItemId(e.target.value)
                            }
                            className={RB_INPUT}
                          >
                            {bookablePackages.map((pkg) => (
                              <option key={pkg.id} value={pkg.id}>
                                {pkg.title} — sisa {pkg.remaining}/
                                {pkg.totalSessions || pkg.quantity} sesi
                                {pkg.bonus_sessions > 0
                                  ? ` (+${pkg.bonus_sessions} bonus)`
                                  : ""}{" "}
                                ({pkg.order_code})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                            Catatan materi untuk sesi (opsional)
                          </label>
                          <input
                            type="text"
                            value={bookingNotes}
                            onChange={(e) => setBookingNotes(e.target.value)}
                            placeholder="mis. Evaluasi opening Sicilian & endgame"
                            className={RB_INPUT}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3 text-sm text-neutral-300">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#B19EEF]" />
                          <div>
                            <p className="text-xs font-semibold text-white">
                              Belum ada kuota pertemuan terverifikasi
                            </p>
                            <p className="text-xs text-neutral-400">
                              Kamu tetap bisa melihat ketersediaan jadwal
                              pelatih. Untuk booking, beli kelas dan tunggu
                              verifikasi Admin CMS.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => spaNavigate("/class")}
                          className={`${RB_PRIMARY_BTN} h-8`}
                        >
                          <span>Beli Paket Kelas</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Unified Split Calendar & Day Agenda Panel Body */}
                  <div className={RB_PANEL_BODY}>
                    <div className="grid grid-cols-1 divide-y divide-white/[0.07] lg:grid-cols-[360px_1fr] lg:divide-x lg:divide-y-0">
                      {/* Left Calendar Grid */}
                      <div className="p-4 sm:p-5">
                        <div className="mb-4 flex items-center justify-between">
                          <h3 className="font-instrument-serif text-2xl capitalize text-[#fafafa]">
                            {monthLabel}
                          </h3>
                          <span className="font-mono text-[11px] uppercase text-neutral-500">
                            {monthSlots.length} slot
                          </span>
                        </div>

                        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] uppercase text-neutral-500">
                          {DAY_HEADERS.map((d) => (
                            <div key={d} className="py-1.5">
                              {d}
                            </div>
                          ))}
                        </div>

                        <div className="mt-1 grid grid-cols-7 gap-1">
                          {monthCells.map((dateStr, idx) => {
                            if (!dateStr) {
                              return (
                                <div key={`empty-${idx}`} className="h-11" />
                              );
                            }
                            const dayNum = Number(dateStr.slice(8, 10));
                            const list = slotsByDate[dateStr] || [];
                            const openCount = list.filter(
                              (s) => !bookedSlotIds.has(s.id),
                            ).length;
                            const isSelected = dateStr === selectedDate;
                            const isToday = dateStr === todayStr;
                            const isPast = dateStr < todayStr;

                            return (
                              <button
                                key={dateStr}
                                type="button"
                                onClick={() => setSelectedDate(dateStr)}
                                className={`relative flex h-11 cursor-pointer flex-col items-center justify-center rounded-lg border text-xs transition ${
                                  isSelected
                                    ? "border-[#B19EEF] bg-[#B19EEF]/18 text-white shadow-[0_0_16px_-4px_rgba(177,158,239,0.5)]"
                                    : isPast
                                      ? "border-transparent bg-transparent text-neutral-600 hover:bg-white/[0.03]"
                                      : "border-white/[0.06] bg-white/[0.02] text-neutral-200 hover:border-white/20 hover:bg-white/[0.05]"
                                }`}
                              >
                                {isToday && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-[#B19EEF]"
                                  />
                                )}
                                <span
                                  className={`font-medium tabular-nums ${
                                    isToday ? "text-[#B19EEF]" : ""
                                  }`}
                                >
                                  {dayNum}
                                </span>
                                {list.length > 0 && (
                                  <span className="mt-0.5 flex items-center gap-1">
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        openCount > 0 && !isPast
                                          ? "bg-emerald-400"
                                          : "bg-neutral-600"
                                      }`}
                                    />
                                    {openCount > 0 && !isPast && (
                                      <span className="font-mono text-[9px] leading-none text-emerald-300">
                                        {openCount}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Day Slot Agenda */}
                      <div className="flex min-w-0 flex-col">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#B19EEF]">
                              Agenda Slot Tanggal
                            </p>
                            <h3 className="mt-0.5 font-instrument-serif text-2xl text-[#fafafa]">
                              {formatDateId(selectedDate)}
                            </h3>
                          </div>
                          <span
                            className={`inline-flex h-6 items-center rounded-md border px-2 font-mono text-[11px] tabular-nums ${
                              dayOpenCount > 0
                                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                                : "border-white/10 bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            {dayOpenCount} tersedia
                          </span>
                        </div>

                        {loadingSlots ? (
                          <div className="space-y-2 p-4 sm:p-5">
                            <div className="h-14 animate-pulse rounded-lg bg-white/[0.05]" />
                            <div className="h-14 animate-pulse rounded-lg bg-white/[0.05]" />
                          </div>
                        ) : daySlots.length === 0 ? (
                          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                            <Clock className="mb-2 h-6 w-6 text-neutral-600" />
                            <p className="text-sm text-neutral-400">
                              Belum ada slot tersedia pada tanggal ini.
                            </p>
                            <p className="mt-1 text-xs text-neutral-500">
                              Pilih tanggal lain yang memiliki indikator titik
                              hijau di kalender.
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-white/[0.06]">
                            {daySlots.map((slot) => {
                              const isTaken = bookedSlotIds.has(slot.id);
                              const mine = myBookingBySlotId.get(slot.id);
                              const isPast = slot.slot_date < todayStr;
                              const canBook =
                                !isTaken &&
                                !isPast &&
                                Boolean(selectedOrderItemId) &&
                                bookingBusySlotId !== slot.id;

                              return (
                                <div
                                  key={slot.id}
                                  className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.025] sm:flex-row sm:items-center sm:px-5"
                                >
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono text-sm font-semibold tabular-nums text-white">
                                        {formatTimeShort(slot.start_time)} –{" "}
                                        {formatTimeShort(slot.end_time)} WIB
                                      </span>
                                      <span className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium uppercase text-neutral-300">
                                        {slot.mode === "offline"
                                          ? "Tatap Muka"
                                          : "Online"}
                                      </span>
                                    </div>
                                    {slot.notes && (
                                      <p className="mt-1 text-xs text-neutral-400">
                                        {slot.notes}
                                      </p>
                                    )}
                                  </div>

                                  {mine ? (
                                    <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#B19EEF]/40 bg-[#B19EEF]/15 px-3 text-xs font-medium text-[#fafafa]">
                                      <CheckCircle2 className="h-3.5 w-3.5 text-[#B19EEF]" />
                                      Booking Kamu
                                    </span>
                                  ) : isTaken ? (
                                    <span className="inline-flex h-8 shrink-0 items-center rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs text-neutral-500">
                                      Sudah Terisi
                                    </span>
                                  ) : isPast ? (
                                    <span className="inline-flex h-8 shrink-0 items-center rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs text-neutral-500">
                                      Lewat
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!canBook}
                                      onClick={() => handleBookSlot(slot.id)}
                                      className={`${RB_PRIMARY_BTN} h-8`}
                                    >
                                      {bookingBusySlotId === slot.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <span>Booking Slot Ini</span>
                                      )}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* My Booked Sessions */}
                <section className={RB_PANEL}>
                  <div className={RB_PANEL_HEAD}>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-sm font-medium text-[#fafafa]">
                        Jadwal Sesi Saya
                      </h2>
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[#B19EEF]/30 bg-[#B19EEF]/15 px-1.5 font-mono text-[11px] tabular-nums text-[#d8ccff]">
                        {bookings.length}
                      </span>
                    </div>

                    {scheduledBookingsWithSlots.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadIcsFile(
                            scheduledBookingsWithSlots.map((b) => ({
                              uid: `booking-${b.id}`,
                              title: `[Dziths Chess] ${b.course_title}`,
                              date: b.coach_slots.slot_date,
                              startTime: b.coach_slots.start_time,
                              endTime: b.coach_slots.end_time,
                              location:
                                b.meeting_link ||
                                b.coach_slots.location_or_link ||
                                "Online",
                              description: b.student_notes || "",
                            })),
                            "jadwal-kelas-dziths.ics",
                          )
                        }
                        className={`${RB_SECONDARY_BTN} h-8`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Semua (.ics)</span>
                      </button>
                    )}
                  </div>

                  <div className={RB_PANEL_BODY}>
                    {bookings.length === 0 ? (
                      <div className="px-6 py-10 text-center">
                        <CalendarIcon className="mx-auto mb-2.5 h-8 w-8 text-neutral-500" />
                        <p className="text-sm font-medium text-[#fafafa]">
                          Kamu belum memiliki jadwal sesi
                        </p>
                        <p className="mt-1 text-xs text-neutral-400">
                          Pilih tanggal tersedia di kalender ketersediaan
                          pelatih di bawah untuk memesan jadwal latihan.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 divide-y divide-white/[0.06] xl:grid-cols-2 xl:gap-px xl:divide-y-0 xl:bg-white/[0.06]">
                        {bookings.map((b) => {
                          const slot = b.coach_slots;
                          const st =
                            BOOKING_STATUS[b.status] || BOOKING_STATUS.scheduled;
                          const badgeParts = slot
                            ? getDateBadgeParts(slot.slot_date)
                            : null;
                          const gcalUrl = slot
                            ? buildGoogleCalendarUrl({
                                title: `[Dziths Chess] ${b.course_title}`,
                                date: slot.slot_date,
                                startTime: slot.start_time,
                                endTime: slot.end_time,
                                location:
                                  b.meeting_link ||
                                  slot.location_or_link ||
                                  "Online",
                                description: [
                                  `Kelas: ${b.course_title}`,
                                  b.student_notes
                                    ? `Catatan: ${b.student_notes}`
                                    : "",
                                  b.coach_notes
                                    ? `Catatan Coach: ${b.coach_notes}`
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join("\n"),
                              })
                            : null;

                          return (
                            <div
                              key={b.id}
                              className="flex flex-col justify-between bg-[#0a0a0e] p-4 transition-colors hover:bg-[#101017] sm:p-5"
                            >
                              <div className="flex items-start gap-3.5">
                                {badgeParts && (
                                  <div className="w-14 shrink-0 rounded-xl border border-white/[0.08] bg-[#14141c] py-2 text-center">
                                    <p className="font-mono text-[10px] font-medium text-[#B19EEF]">
                                      {badgeParts.weekday}
                                    </p>
                                    <p className="font-instrument-serif text-2xl leading-tight tabular-nums text-[#fafafa]">
                                      {badgeParts.day}
                                    </p>
                                    <p className="font-mono text-[10px] text-neutral-400">
                                      {badgeParts.month}
                                    </p>
                                  </div>
                                )}

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <h3 className="text-sm font-semibold capitalize text-[#fafafa]">
                                      {b.course_title}
                                    </h3>
                                    <span
                                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${st.cls}`}
                                    >
                                      {st.label}
                                    </span>
                                  </div>

                                  {slot && (
                                    <div className="mt-2 space-y-1 text-xs text-neutral-300">
                                      <p className="flex items-center gap-1.5 text-neutral-300">
                                        <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#B19EEF]" />
                                        <span>
                                          {formatDateId(slot.slot_date)}
                                        </span>
                                      </p>
                                      <p className="flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#B19EEF]" />
                                        <span className="font-mono tabular-nums">
                                          {formatTimeShort(slot.start_time)} –{" "}
                                          {formatTimeShort(slot.end_time)} WIB
                                        </span>
                                        <span className="text-neutral-500">
                                          ·
                                        </span>
                                        <span>
                                          {slot.mode === "offline"
                                            ? "Tatap Muka"
                                            : "Online"}
                                        </span>
                                      </p>
                                      {(b.meeting_link ||
                                        slot.location_or_link) && (
                                        <p className="flex items-center gap-1.5 text-neutral-400">
                                          {slot.mode === "offline" ? (
                                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B19EEF]" />
                                          ) : (
                                            <Video className="h-3.5 w-3.5 shrink-0 text-[#B19EEF]" />
                                          )}
                                          <span className="truncate">
                                            {b.meeting_link ||
                                              slot.location_or_link}
                                          </span>
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {b.coach_notes && (
                                    <p className="mt-2.5 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-xs text-neutral-300">
                                      <strong className="text-[#B19EEF]">
                                        Catatan Coach:
                                      </strong>{" "}
                                      {b.coach_notes}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
                                {gcalUrl && b.status !== "cancelled" && (
                                  <a
                                    href={gcalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`${RB_ACCENT_BTN} h-8`}
                                  >
                                    <span>+ Google Calendar</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                                {slot && b.status !== "cancelled" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadIcsFile(
                                        {
                                          uid: `booking-${b.id}`,
                                          title: `[Dziths Chess] ${b.course_title}`,
                                          date: slot.slot_date,
                                          startTime: slot.start_time,
                                          endTime: slot.end_time,
                                          location:
                                            b.meeting_link ||
                                            slot.location_or_link ||
                                            "Online",
                                          description: b.student_notes || "",
                                        },
                                        `sesi-${slot.slot_date}.ics`,
                                      )
                                    }
                                    className={`${RB_SECONDARY_BTN} h-8`}
                                  >
                                    <Download className="h-3 w-3" />
                                    <span>.ics</span>
                                  </button>
                                )}
                                {journalByBookingId[b.id] && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openLinkedJournal(
                                        journalByBookingId[b.id].id,
                                      )
                                    }
                                    className={`${RB_ACCENT_BTN} h-8 border-emerald-400/30 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25`}
                                  >
                                    <ClipboardList className="h-3.5 w-3.5" />
                                    <span>Lihat Jurnal Latihan</span>
                                  </button>
                                )}
                                {b.status === "scheduled" && (
                                  <button
                                    type="button"
                                    disabled={cancellingId === b.id}
                                    onClick={() => handleCancelBooking(b.id)}
                                    className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-400/25 bg-red-500/10 px-3 text-xs font-medium text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                                  >
                                    {cancellingId === b.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <XCircle className="h-3 w-3" />
                                    )}
                                    <span>Batalkan</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* TAB: JURNAL LATIHAN */}
            {tab === "journal" && (
              <TrainingJournalPanel
                entries={journals}
                loading={loadingData}
                studentName={displayName}
                highlightId={highlightJournalId}
              />
            )}

            {/* TAB 3: RIWAYAT PEMBELIAN — React Bits Pro billing-1 Order Ledger */}
            {tab === "orders" && (
              <section className={RB_PANEL}>
                <div className={RB_PANEL_HEAD}>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-sm font-medium text-[#fafafa]">
                      Riwayat Pembelian
                    </h2>
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-white/[0.07] px-1.5 font-mono text-[11px] tabular-nums text-neutral-300">
                      {filteredOrders.length}
                    </span>
                  </div>

                  {orders.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
                        <input
                          type="search"
                          value={orderQuery}
                          onChange={(e) => setOrderQuery(e.target.value)}
                          placeholder="Cari kode atau item…"
                          className="h-8 w-44 rounded-lg border border-white/[0.1] bg-[#0a0a0e] pl-8 pr-2.5 text-xs text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none sm:w-52"
                        />
                      </div>

                      <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] p-0.5">
                        {[
                          { key: "all", label: "Semua" },
                          { key: "pending", label: "Menunggu" },
                          { key: "paid", label: "Terverifikasi" },
                          { key: "completed", label: "Selesai" },
                        ].map((f) => {
                          const active = orderStatusFilter === f.key;
                          return (
                            <button
                              key={f.key}
                              type="button"
                              onClick={() => setOrderStatusFilter(f.key)}
                              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                                active
                                  ? "bg-[#1e1d29] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                                  : "text-neutral-400 hover:text-neutral-200"
                              }`}
                            >
                              {f.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className={RB_PANEL_BODY}>
                  {loadingData ? (
                    <div className="space-y-2 p-4 sm:p-5">
                      <div className="h-14 animate-pulse rounded-lg bg-white/[0.05]" />
                      <div className="h-14 animate-pulse rounded-lg bg-white/[0.05]" />
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                      <History className="mx-auto mb-3 h-9 w-9 text-neutral-500" />
                      <p className="font-instrument-serif text-2xl text-[#fafafa]">
                        Belum ada riwayat transaksi
                      </p>
                      <p className="mt-1 text-sm text-[#a3a3a3]">
                        Setiap checkout buku atau kelas yang kamu lakukan akan
                        muncul di sini.
                      </p>
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="px-6 py-10 text-center">
                      <p className="text-sm font-medium text-[#fafafa]">
                        Tidak ada transaksi yang cocok dengan filter
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderQuery("");
                          setOrderStatusFilter("all");
                        }}
                        className={`${RB_SECONDARY_BTN} mt-3 h-8`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Filter</span>
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-white/[0.07] bg-white/[0.02] font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                            <th className="px-4 py-3 font-medium sm:px-5">
                              Kode & Tanggal
                            </th>
                            <th className="px-4 py-3 font-medium">
                              Item Pesanan
                            </th>
                            <th className="px-4 py-3 font-medium text-right">
                              Total
                            </th>
                            <th className="px-4 py-3 font-medium text-right sm:px-5">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {filteredOrders.map((ord) => {
                            const st =
                              ORDER_STATUS[ord.status] || ORDER_STATUS.pending;
                            return (
                              <tr
                                key={ord.id}
                                className="align-top transition-colors hover:bg-white/[0.02]"
                              >
                                <td className="whitespace-nowrap px-4 py-4 sm:px-5">
                                  <span className="inline-block rounded-md border border-[#B19EEF]/25 bg-[#B19EEF]/10 px-2 py-0.5 font-mono text-xs font-semibold text-[#d8ccff]">
                                    {ord.order_code}
                                  </span>
                                  <p className="mt-1.5 text-xs text-neutral-400">
                                    {fmtDateTime(ord.created_at)}
                                  </p>
                                </td>

                                <td className="min-w-[260px] px-4 py-4">
                                  <div className="space-y-2">
                                    {(ord.order_items || []).map((it) => {
                                      const isVerifiedOrder =
                                        ord.status === "paid" ||
                                        ord.status === "completed";
                                      const ebookInfo =
                                        it.item_type === "book" && isVerifiedOrder
                                          ? resolveEbookInfo(it, bookMetaById)
                                          : null;

                                      return (
                                        <div
                                          key={it.id}
                                          className="flex flex-wrap items-center justify-between gap-2 text-xs"
                                        >
                                          <div className="min-w-0">
                                            <span className="mr-2 rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase text-neutral-300">
                                              {it.item_type === "course"
                                                ? "Kelas"
                                                : "Buku"}
                                            </span>
                                            <span className="font-medium capitalize text-[#fafafa]">
                                              {it.title}
                                            </span>
                                            <span className="ml-2 text-neutral-400">
                                              ({it.quantity}{" "}
                                              {it.item_type === "course"
                                                ? "pertemuan"
                                                : "buku"}{" "}
                                              × {formatRp(it.price)})
                                            </span>
                                            {it.item_type === "course" &&
                                              Number(it.bonus_sessions) > 0 && (
                                                <span className="ml-2 inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                                                  +{it.bonus_sessions} bonus sesi
                                                </span>
                                              )}
                                            {ebookInfo?.hasEbook && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleOpenEbook({
                                                    ...it,
                                                    ...ebookInfo,
                                                  })
                                                }
                                                className="ml-2 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#B19EEF]/35 bg-[#B19EEF]/15 px-2 py-0.5 text-[11px] font-medium text-[#e9e0ff] hover:bg-[#B19EEF]/25"
                                              >
                                                <FileText className="h-3 w-3" />
                                                <span>Buka PDF</span>
                                              </button>
                                            )}
                                          </div>
                                          <span className="font-mono tabular-nums text-neutral-300">
                                            {formatRp(it.subtotal)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {ord.admin_note && (
                                    <div className="mt-2.5 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-neutral-300">
                                      <strong className="text-[#B19EEF]">
                                        Catatan Admin:
                                      </strong>{" "}
                                      {ord.admin_note}
                                    </div>
                                  )}
                                </td>

                                <td className="whitespace-nowrap px-4 py-4 text-right">
                                  <span className="font-instrument-serif text-xl tabular-nums text-[#fafafa]">
                                    {formatRp(ord.total_amount)}
                                  </span>
                                </td>

                                <td className="whitespace-nowrap px-4 py-4 text-right sm:px-5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${st.cls}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                                    />
                                    {st.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 4: PROFIL SAYA — React Bits Pro settings-form-2 Ruled Panel */}
            {tab === "profile" && (
              <div className="max-w-3xl space-y-6">
              <section className={RB_PANEL}>
                <form onSubmit={handleSaveProfile}>
                  <div className={RB_PANEL_HEAD}>
                    <div>
                      <h2 className="text-sm font-medium text-[#fafafa]">
                        Pengaturan Profil
                      </h2>
                      <p className="text-xs text-neutral-400">
                        Data ini otomatis dipakai saat checkout dan booking
                        jadwal latihan.
                      </p>
                    </div>
                    {isProfileDirty && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        Belum disimpan
                      </span>
                    )}
                  </div>

                  <div className={RB_PANEL_BODY}>
                    <div className="divide-y divide-white/[0.06]">
                      {/* Email */}
                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor="profile-email"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Email Akun
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Email terverifikasi yang terhubung ke akun Dziths
                            Chess.
                          </p>
                        </div>
                        <div className="w-full sm:w-80 sm:shrink-0">
                          <input
                            id="profile-email"
                            type="email"
                            disabled
                            value={user?.email || ""}
                            className={RB_INPUT}
                          />
                        </div>
                      </div>

                      {/* Nama Lengkap */}
                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor="profile-name"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Nama Lengkap
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Ditampilkan ke Coach dan pada invoice pemesanan.
                          </p>
                        </div>
                        <div className="w-full sm:w-80 sm:shrink-0">
                          <input
                            id="profile-name"
                            type="text"
                            required
                            value={profileForm.full_name}
                            onChange={(e) =>
                              setProfileForm((f) => ({
                                ...f,
                                full_name: e.target.value,
                              }))
                            }
                            className={RB_INPUT}
                          />
                        </div>
                      </div>

                      {/* Nomor WhatsApp */}
                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor="profile-phone"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Nomor WhatsApp
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Untuk konfirmasi order dan link Zoom/GMeet kelas.
                          </p>
                        </div>
                        <div className="w-full sm:w-80 sm:shrink-0">
                          <input
                            id="profile-phone"
                            type="tel"
                            value={profileForm.phone}
                            onChange={(e) =>
                              setProfileForm((f) => ({
                                ...f,
                                phone: e.target.value,
                              }))
                            }
                            placeholder="08xxxxxxxxxx"
                            className={RB_INPUT}
                          />
                        </div>
                      </div>

                      {/* Rating Catur / Level */}
                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor="profile-rating"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Rating Catur / Level
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Membantu Coach menyesuaikan materi latihan (opsional).
                          </p>
                        </div>
                        <div className="relative w-full sm:w-80 sm:shrink-0">
                          <Award className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                          <input
                            id="profile-rating"
                            type="text"
                            value={profileForm.chess_rating}
                            onChange={(e) =>
                              setProfileForm((f) => ({
                                ...f,
                                chess_rating: e.target.value,
                              }))
                            }
                            placeholder="mis. Chess.com 1450 / Pemula / FIDE 1700"
                            className={`${RB_INPUT} pl-9`}
                          />
                        </div>
                      </div>

                      {/* Alamat Lengkap */}
                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1 sm:pt-1">
                          <label
                            htmlFor="profile-address"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Alamat Lengkap
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Dipakai otomatis untuk pengiriman e-book fisik/domisili.
                          </p>
                        </div>
                        <div className="w-full sm:w-80 sm:shrink-0">
                          <textarea
                            id="profile-address"
                            rows={3}
                            value={profileForm.address}
                            onChange={(e) =>
                              setProfileForm((f) => ({
                                ...f,
                                address: e.target.value,
                              }))
                            }
                            placeholder="Alamat pengiriman buku / domisili"
                            className="w-full rounded-lg border border-white/[0.12] bg-[#111116] p-3 text-sm text-[#fafafa] placeholder:text-neutral-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] transition hover:border-white/25 focus:border-[#B19EEF] focus:outline-none focus:ring-2 focus:ring-[#B19EEF]/20"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={RB_PANEL_FOOT}>
                    <span className="text-xs text-neutral-400">
                      {isProfileDirty
                        ? "Ada perubahan yang belum disimpan"
                        : `Tersimpan atas nama ${displayName}`}
                    </span>
                    <div className="flex items-center gap-2">
                      {isProfileDirty && (
                        <button
                          type="button"
                          onClick={() => setProfileForm(savedProfileSnapshot)}
                          className={`${RB_SECONDARY_BTN} h-9`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset</span>
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className={`${RB_PRIMARY_BTN} h-9 px-4`}
                      >
                        {savingProfile ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>Simpan Profil</span>
                      </button>
                    </div>
                  </div>
                </form>
              </section>

              {/* Security & Change Password */}
              <section className={RB_PANEL}>
                <form onSubmit={handleChangePassword}>
                  <div className={RB_PANEL_HEAD}>
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-medium text-[#fafafa]">
                        <KeyRound className="h-4 w-4 text-[#B19EEF]" />
                        Keamanan Akun &amp; Ganti Password
                      </h2>
                      <p className="text-xs text-neutral-400">
                        Segera ganti ke password pribadimu jika baru login
                        memakai password sementara dari Admin.
                      </p>
                    </div>
                  </div>

                  <div className={RB_PANEL_BODY}>
                    <div className="divide-y divide-white/[0.06]">
                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor="account-new-password"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Password Baru
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Minimal 6 karakter.
                          </p>
                        </div>
                        <div className="relative w-full sm:w-80 sm:shrink-0">
                          <input
                            id="account-new-password"
                            type={showNewPassword ? "text" : "password"}
                            required
                            minLength={6}
                            maxLength={72}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Masukkan password baru"
                            className={`${RB_INPUT} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((v) => !v)}
                            aria-label={
                              showNewPassword
                                ? "Sembunyikan password"
                                : "Lihat password"
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-neutral-400 hover:text-white"
                          >
                            {showNewPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor="account-confirm-password"
                            className="block text-sm font-medium text-[#fafafa]"
                          >
                            Ulangi Password Baru
                          </label>
                          <p className="mt-0.5 text-xs text-neutral-400">
                            Pastikan sama persis dengan password baru di atas.
                          </p>
                        </div>
                        <div className="w-full sm:w-80 sm:shrink-0">
                          <input
                            id="account-confirm-password"
                            type={showNewPassword ? "text" : "password"}
                            required
                            minLength={6}
                            maxLength={72}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Ketik ulang password baru"
                            className={RB_INPUT}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={RB_PANEL_FOOT}>
                    <span className="text-xs text-neutral-400">
                      Riwayat belanja, kelas, dan jurnal tidak berubah.
                    </span>
                    <button
                      type="submit"
                      disabled={
                        savingPassword ||
                        newPassword.length < 6 ||
                        !confirmPassword
                      }
                      className={`${RB_PRIMARY_BTN} h-9 px-4`}
                    >
                      {savingPassword ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="h-3.5 w-3.5" />
                      )}
                      <span>Simpan Password</span>
                    </button>
                  </div>
                </form>
              </section>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <Cart />

      <ReviewModal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        target={reviewTarget}
        defaultName={displayName}
        defaultRatingLabel={profileForm.chess_rating}
        onSaved={(savedReview) => {
          if (savedReview?.order_item_id) {
            setMyReviewsByOrderItemId((prev) => ({
              ...prev,
              [savedReview.order_item_id]: savedReview,
            }));
          }
          showToast("Testimoni berhasil disimpan!", "success");
        }}
      />

      {/* Dark Editorial PDF Reader Modal */}
      <AnimatePresence>
        {pdfViewer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setPdfViewer(null)}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111116] shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B19EEF]/35 bg-[#B19EEF]/15 text-[#B19EEF]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#fafafa]">
                      {pdfViewer.title}
                    </h3>
                    <p className="truncate font-mono text-[11px] text-neutral-400">
                      {pdfViewer.fileName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={pdfViewer.downloadUrl}
                    download={pdfViewer.fileName}
                    className={`${RB_PRIMARY_BTN} h-8`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </a>
                  <a
                    href={pdfViewer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${RB_SECONDARY_BTN} h-8`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Tab Baru</span>
                  </a>
                  <button
                    type="button"
                    aria-label="Tutup pembaca PDF"
                    onClick={() => setPdfViewer(null)}
                    className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 bg-[#0a0a0e]">
                <iframe
                  src={pdfViewer.url}
                  title={pdfViewer.title}
                  className="h-full w-full border-0 bg-[#0a0a0e]"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
