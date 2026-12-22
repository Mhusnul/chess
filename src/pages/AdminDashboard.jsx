import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  HelpCircle,
  MapPin,
  Medal,
  Newspaper,
  RefreshCw,
  ShoppingBag,
  Star,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import BlurText from "../components/reactbits/BlurText";
import ShinyText from "../components/reactbits/ShinyText";
import CountUp from "../components/reactbits/CountUp";
import { supabase } from "../utils/supabase";
import { CLASS_TYPES } from "../hooks/useCourseDataFixed";
import {
  formatDateId,
  formatTimeShort,
  toIsoDate,
} from "../utils/calendarSync";

const greeting = () => {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
};

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const fmtShortDay = (iso) =>
  iso
    ? new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      })
    : "";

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

const fmtCurrency = (n) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

const fmtCompactRp = (n) => {
  const num = Number(n || 0);
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",")} jt`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)} rb`;
  }
  return String(num);
};

const DARK_ORDER_STATUS = {
  pending: {
    label: "Menunggu",
    cls: "border-amber-400/35 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  paid: {
    label: "Dibayar",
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

// React Bits Pro dashboard-3 nested panel tokens
const RB_PANEL =
  "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111116] text-[#fafafa]";
const RB_PANEL_HEAD =
  "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5";
const RB_PANEL_BODY =
  "mx-1.5 mb-1.5 flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#0a0a0e]";
const RB_SECONDARY_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#16161d] px-3 text-xs font-medium text-[#fafafa] transition hover:border-white/25 hover:bg-[#1e1e28] active:scale-[0.98] disabled:opacity-50";

function Sparkline({ values = [] }) {
  const gradId = useId();
  const safeValues = values.length > 1 ? values : [0, 0];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const span = max - min || 1;

  const points = safeValues
    .map((v, i) => {
      const x = (i / (safeValues.length - 1)) * 100;
      const y = 88 - ((v - min) / span) * 76;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  const areaPoints = `0,100 ${points} 100,100`;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-9 w-20 shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B19EEF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#B19EEF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        points={points}
        fill="none"
        stroke="#B19EEF"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const buildDailySeries = (orders, days = 14) => {
  const out = [];
  const byDate = {};
  for (const o of orders) {
    if (!o.created_at) continue;
    const key = new Date(o.created_at).toISOString().slice(0, 10);
    if (!byDate[key]) byDate[key] = { count: 0, revenue: 0 };
    byDate[key].count += 1;
    if (o.status === "paid" || o.status === "completed") {
      byDate[key].revenue += Number(o.total_amount) || 0;
    }
  }
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const entry = byDate[key] || { count: 0, revenue: 0 };
    out.push({
      date: key,
      label: fmtShortDay(key),
      count: entry.count,
      revenue: entry.revenue,
    });
  }
  return out;
};

function MemberDonutChart({ segments = [], totalMembers = 0 }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const size = 168;
  const strokeWidth = 20;
  const center = size / 2;
  const radius = center - strokeWidth / 2 - 4;
  const circumference = 2 * Math.PI * radius;

  const total = segments.reduce((s, seg) => s + seg.value, 0);
  let cumulative = 0;

  const hoveredSeg = hoveredIdx !== null ? segments[hoveredIdx] : null;
  const hoveredPct =
    hoveredSeg && total > 0 ? Math.round((hoveredSeg.value / total) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex shrink-0 items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            segments.map((seg, idx) => {
              if (seg.value <= 0) return null;
              const fraction = seg.value / total;
              const segLen = fraction * circumference;
              const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;
              const drawLen = Math.max(0, segLen - gap);
              const dashOffset = -cumulative * circumference;
              cumulative += fraction;
              const isHovered = hoveredIdx === idx;

              return (
                <circle
                  key={seg.key}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${drawLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${center} ${center})`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer transition-all duration-200"
                  style={{
                    opacity: hoveredIdx !== null && !isHovered ? 0.45 : 1,
                  }}
                />
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {hoveredSeg ? (
            <>
              <span className="font-instrument-serif text-3xl leading-none tabular-nums text-[#fafafa]">
                {hoveredSeg.value}
              </span>
              <span className="mt-1 font-mono text-[10px] text-[#B19EEF]">
                {hoveredPct}% · {hoveredSeg.shortLabel}
              </span>
            </>
          ) : (
            <>
              <CountUp
                to={totalMembers}
                duration={0.8}
                className="font-instrument-serif text-3xl leading-none tabular-nums text-[#fafafa]"
              />
              <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                Member
              </span>
            </>
          )}
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 divide-y divide-white/[0.06]">
        {segments.map((seg, idx) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex cursor-pointer items-center justify-between gap-2 py-2.5 text-xs transition-colors ${
                isHovered ? "text-[#fafafa]" : "text-neutral-300"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.label}</span>
              </div>
              <span className="shrink-0 font-mono tabular-nums text-neutral-400">
                <strong className="text-[#fafafa]">{seg.value}</strong> ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const AdminDashboard = () => {
  const [data, setData] = useState({
    orders: [],
    courses: [],
    books: [],
    blogs: [],
    achievements: [],
    communities: [],
    faqs: [],
    bookings: [],
    reviews: [],
    users: [],
    journalsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartMetric, setChartMetric] = useState("count"); // "count" | "revenue"
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [memberListTab, setMemberListTab] = useState("recent"); // "recent" | "top"

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const [
      orders,
      courses,
      books,
      blogs,
      achievements,
      communities,
      faqs,
      bookings,
      reviews,
      usersRes,
      journalsRes,
    ] = await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(quantity)")
        .order("created_at", { ascending: false }),
      supabase
        .from("courses")
        .select("id,title,price,class_type,pertemuan,jam_pelatihan,is_active")
        .order("id", { ascending: false }),
      supabase.from("books").select("id,title,price,category,is_active"),
      supabase
        .from("blogs")
        .select("id,title,slug,category,read_time,is_published,published_at")
        .order("published_at", { ascending: false }),
      supabase.from("achievements").select("id,medal,is_active"),
      supabase.from("communities").select("id,is_active"),
      supabase.from("faqs").select("id,is_active"),
      supabase
        .from("class_bookings")
        .select(
          "id,status,course_title,student_name,student_phone,student_notes,created_at,coach_slots(slot_date,start_time,end_time,mode,location_or_link)",
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("product_reviews")
        .select(
          "id,item_type,item_title,reviewer_name,reviewer_rating_label,rating,comment,image_url,is_visible,created_at",
        )
        .order("created_at", { ascending: false }),
      supabase.rpc("get_admin_users_overview"),
      supabase
        .from("training_journals")
        .select("id", { count: "exact", head: true }),
    ]);

    setData({
      orders: orders.data || [],
      courses: courses.data || [],
      books: books.data || [],
      blogs: blogs.data || [],
      achievements: achievements.data || [],
      communities: communities.data || [],
      faqs: faqs.data || [],
      bookings: bookings.data || [],
      reviews: reviews.data || [],
      users: usersRes.data || [],
      journalsCount: journalsRes.count || 0,
    });
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Metrics
  const paidOrders = useMemo(
    () =>
      data.orders.filter(
        (o) => o.status === "paid" || o.status === "completed",
      ),
    [data.orders],
  );
  const pendingOrders = useMemo(
    () => data.orders.filter((o) => o.status === "pending"),
    [data.orders],
  );
  const cancelledOrders = useMemo(
    () => data.orders.filter((o) => o.status === "cancelled"),
    [data.orders],
  );

  const confirmedRevenue = useMemo(
    () => paidOrders.reduce((s, o) => s + (o.total_amount || 0), 0),
    [paidOrders],
  );
  const pendingRevenue = useMemo(
    () => pendingOrders.reduce((s, o) => s + (o.total_amount || 0), 0),
    [pendingOrders],
  );

  const activeCourses = useMemo(
    () => data.courses.filter((c) => c.is_active).length,
    [data.courses],
  );
  const activeBooks = useMemo(
    () => data.books.filter((b) => b.is_active).length,
    [data.books],
  );
  const publishedBlogs = useMemo(
    () => data.blogs.filter((b) => b.is_published).length,
    [data.blogs],
  );
  const activeAchievements = useMemo(
    () => data.achievements.filter((a) => a.is_active).length,
    [data.achievements],
  );
  const activeCommunities = useMemo(
    () => data.communities.filter((c) => c.is_active).length,
    [data.communities],
  );
  const activeFaqs = useMemo(
    () => data.faqs.filter((f) => f.is_active).length,
    [data.faqs],
  );
  const scheduledBookingsCount = useMemo(
    () => data.bookings.filter((b) => b.status === "scheduled").length,
    [data.bookings],
  );
  const avgRating = useMemo(() => {
    if (data.reviews.length === 0) return "0.0";
    const total = data.reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0);
    return (total / data.reviews.length).toFixed(1);
  }, [data.reviews]);

  const upcomingSchedules = useMemo(() => {
    const todayIso = toIsoDate(new Date());
    const scheduled = data.bookings.filter(
      (b) => b.status === "scheduled" && b.coach_slots,
    );
    const future = scheduled
      .filter((b) => b.coach_slots.slot_date >= todayIso)
      .sort((a, b) => {
        const cmp = a.coach_slots.slot_date.localeCompare(
          b.coach_slots.slot_date,
        );
        if (cmp !== 0) return cmp;
        return a.coach_slots.start_time.localeCompare(
          b.coach_slots.start_time,
        );
      });
    const list =
      future.length > 0
        ? future
        : [...scheduled].sort((a, b) =>
            b.coach_slots.slot_date.localeCompare(a.coach_slots.slot_date),
          );
    return list.slice(0, 5);
  }, [data.bookings]);

  const series14 = useMemo(() => buildDailySeries(data.orders, 14), [data.orders]);
  const series7 = useMemo(() => series14.slice(-7), [series14]);

  const maxBarValue = useMemo(() => {
    const vals = series14.map((d) =>
      chartMetric === "revenue" ? d.revenue : d.count,
    );
    return Math.max(1, ...vals);
  }, [series14, chartMetric]);

  const activeHoverDay =
    hoveredBarIdx !== null ? series14[hoveredBarIdx] : series14[series14.length - 1];

  const total14Orders = useMemo(
    () => series14.reduce((s, d) => s + d.count, 0),
    [series14],
  );
  const total14Revenue = useMemo(
    () => series14.reduce((s, d) => s + d.revenue, 0),
    [series14],
  );
  const peakDay = useMemo(() => {
    let best = null;
    for (const d of series14) {
      const val = chartMetric === "revenue" ? d.revenue : d.count;
      const bestVal = best ? (chartMetric === "revenue" ? best.revenue : best.count) : 0;
      if (val > bestVal) best = d;
    }
    return best;
  }, [series14, chartMetric]);
  const avgOrderValue = useMemo(
    () => (paidOrders.length > 0 ? Math.round(confirmedRevenue / paidOrders.length) : 0),
    [paidOrders, confirmedRevenue],
  );

  const activeCourseRows = useMemo(
    () => data.courses.filter((c) => c.is_active),
    [data.courses],
  );

  const courseByType = useMemo(
    () =>
      CLASS_TYPES.map((t) => ({
        label: t.label.split(" (")[0],
        key: t.value,
        count: activeCourseRows.filter((c) => c.class_type === t.value).length,
      })),
    [activeCourseRows],
  );
  const totalCourses = Math.max(1, activeCourseRows.length);

  const bookByCat = useMemo(
    () =>
      ["Opening", "Middlegame", "Endgame"].map((label) => ({
        label,
        count: data.books.filter((b) => b.category === label).length,
      })),
    [data.books],
  );

  const memberStats = useMemo(() => {
    const members = data.users.filter((u) => !u.is_admin);
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    let active30d = 0;
    let new7d = 0;
    let buyers = 0;
    let verifiedOnly = 0;
    let unverified = 0;

    for (const u of members) {
      const createdMs = u.created_at ? new Date(u.created_at).getTime() : 0;
      const lastMs = u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0;
      if (createdMs > 0 && now - createdMs <= sevenDaysMs) new7d += 1;

      if (!u.email_confirmed_at) {
        unverified += 1;
      } else {
        if (lastMs > 0 && now - lastMs <= thirtyDaysMs) active30d += 1;
        if ((u.verified_orders_count || 0) > 0) buyers += 1;
        else verifiedOnly += 1;
      }
    }

    return {
      members,
      totalMembers: members.length,
      active30d,
      new7d,
      buyers,
      verifiedOnly,
      unverified,
      segments: [
        {
          key: "buyers",
          label: "Pembeli Aktif (Lunas)",
          shortLabel: "Pembeli",
          value: buyers,
          color: "#34d399",
        },
        {
          key: "verifiedOnly",
          label: "Terverifikasi (Belum Order)",
          shortLabel: "Terverifikasi",
          value: verifiedOnly,
          color: "#B19EEF",
        },
        {
          key: "unverified",
          label: "Belum Verifikasi Email",
          shortLabel: "Pending Email",
          value: unverified,
          color: "#fbbf24",
        },
      ],
    };
  }, [data.users]);

  const displayedMembers = useMemo(() => {
    if (memberListTab === "top") {
      return [...memberStats.members]
        .sort(
          (a, b) =>
            (Number(b.total_spent) || 0) - (Number(a.total_spent) || 0) ||
            (Number(b.orders_count) || 0) - (Number(a.orders_count) || 0),
        )
        .slice(0, 5);
    }
    return memberStats.members.slice(0, 5);
  }, [memberStats.members, memberListTab]);

  const moduleCards = [
    {
      label: "Pengguna & Member",
      href: "/admin/users",
      icon: UserCheck,
      total: memberStats.totalMembers,
      sub: `${memberStats.active30d} aktif · ${memberStats.buyers} pembeli`,
    },
    {
      label: "Pesanan",
      href: "/admin/orders",
      icon: ShoppingBag,
      total: data.orders.length,
      sub: `${pendingOrders.length} menunggu verifikasi`,
    },
    {
      label: "Jadwal Pelatih",
      href: "/admin/schedule",
      icon: CalendarDays,
      total: scheduledBookingsCount,
      sub: "Kalender & sync Google Calendar",
    },
    {
      label: "Jurnal Latihan",
      href: "/admin/journals",
      icon: ClipboardList,
      total: data.journalsCount,
      sub: "Catatan repertoar, pilar & analisa",
    },
    {
      label: "Kelas",
      href: "/admin/courses",
      icon: GraduationCap,
      total: data.courses.length,
      sub: `${activeCourses} aktif · ${data.courses.length - activeCourses} draft`,
    },
    {
      label: "Buku & E-Book",
      href: "/admin/books",
      icon: BookOpen,
      total: data.books.length,
      sub: `${activeBooks} aktif · ${data.books.length - activeBooks} draft`,
    },
    {
      label: "Testimoni Pembeli",
      href: "/admin/reviews",
      icon: Star,
      total: data.reviews.length,
      sub: `Rata-rata ★ ${avgRating} terverifikasi`,
    },
    {
      label: "Artikel Blog",
      href: "/admin/blogs",
      icon: Newspaper,
      total: data.blogs.length,
      sub: `${publishedBlogs} tayang · ${data.blogs.length - publishedBlogs} draft`,
    },
    {
      label: "Prestasi",
      href: "/admin/achievements",
      icon: Medal,
      total: data.achievements.length,
      sub: `${activeAchievements} tampil di beranda`,
    },
    {
      label: "Komunitas",
      href: "/admin/communities",
      icon: Users,
      total: data.communities.length,
      sub: `${activeCommunities} platform aktif`,
    },
    {
      label: "FAQ & Pengaturan",
      href: "/admin/settings",
      icon: HelpCircle,
      total: data.faqs.length,
      sub: `${activeFaqs} FAQ aktif & subscriber`,
    },
  ];

  return (
    <AdminLayout>
      {/* Header Row */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/10 px-3 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B19EEF]" />
            <ShinyText
              text="Dziths Chess Command Center"
              speed={4}
              className="text-[11px] font-medium text-[#d8ccff]"
            />
          </div>
          <BlurText
            as="h1"
            text={`${greeting()}, Admin`}
            delay={45}
            className="mt-2.5 font-instrument-serif text-3xl text-[#fafafa] sm:text-4xl"
          />
          <p className="mt-1 text-sm text-neutral-400">
            Ringkasan real-time transaksi, jadwal coaching, katalog produk, dan
            testimoni pembeli.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => loadData(true)}
            className={`${RB_SECONDARY_BTN} h-9`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#B19EEF] ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            <span>{refreshing ? "Memuat…" : "Refresh"}</span>
          </button>
          <a href="/admin/orders" className={`${RB_SECONDARY_BTN} h-9`}>
            <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
            <span>Pesanan</span>
          </a>
          <a href="/admin/schedule" className={`${RB_SECONDARY_BTN} h-9`}>
            <CalendarDays className="h-3.5 w-3.5 text-[#B19EEF]" />
            <span>Jadwal</span>
          </a>
        </div>
      </div>

      {/* Row 1: React Bits Pro dashboard-3 Unified Stat Grid with Live Sparklines */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
          {/* Cell 1: Pendapatan */}
          <div className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-400">
                Pendapatan Terverifikasi
              </span>
              <span className="rounded border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                {paidOrders.length} lunas
              </span>
            </div>
            {loading ? (
              <div className="h-9 w-40 animate-pulse rounded-lg bg-white/[0.06]" />
            ) : (
              <div className="flex items-end justify-between gap-3">
                <p className="font-instrument-serif text-3xl leading-none tabular-nums text-[#fafafa]">
                  {fmtCurrency(confirmedRevenue)}
                </p>
                <Sparkline values={series7.map((d) => d.revenue)} />
              </div>
            )}
            <p className="font-mono text-[11px] text-neutral-500">
              Pending: {fmtCurrency(pendingRevenue)}
            </p>
          </div>

          {/* Cell 2: Total Pesanan */}
          <div className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-400">
                Total Pesanan
              </span>
              <a
                href="/admin/orders"
                className="text-neutral-500 transition hover:text-[#B19EEF]"
                title="Kelola Pesanan"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            {loading ? (
              <div className="h-9 w-24 animate-pulse rounded-lg bg-white/[0.06]" />
            ) : (
              <div className="flex items-end justify-between gap-3">
                <div className="flex items-baseline gap-1.5">
                  <CountUp
                    to={data.orders.length}
                    duration={0.8}
                    className="font-instrument-serif text-3xl leading-none tabular-nums text-[#fafafa]"
                  />
                  <span className="text-xs text-neutral-400">order</span>
                </div>
                <Sparkline values={series7.map((d) => d.count)} />
              </div>
            )}
            <p className="font-mono text-[11px] text-neutral-500">
              {pendingOrders.length} pending · {paidOrders.length} lunas ·{" "}
              {cancelledOrders.length} batal
            </p>
          </div>

          {/* Cell 3: Katalog & Testimoni */}
          <div className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-400">
                Katalog &amp; Testimoni
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-amber-400/25 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                ★ {avgRating}
              </span>
            </div>
            {loading ? (
              <div className="h-9 w-24 animate-pulse rounded-lg bg-white/[0.06]" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <CountUp
                  to={activeCourses + activeBooks}
                  duration={0.8}
                  className="font-instrument-serif text-3xl leading-none tabular-nums text-[#B19EEF]"
                />
                <span className="text-xs text-neutral-400">produk aktif</span>
              </div>
            )}
            <p className="font-mono text-[11px] text-neutral-500">
              {activeCourses} kelas · {activeBooks} buku · {data.reviews.length}{" "}
              ulasan
            </p>
          </div>

          {/* Cell 4: Jadwal & Konten */}
          <div className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-400">
                Jadwal &amp; Konten
              </span>
              <a
                href="/admin/schedule"
                className="text-neutral-500 transition hover:text-[#B19EEF]"
                title="Kelola Jadwal"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            {loading ? (
              <div className="h-9 w-24 animate-pulse rounded-lg bg-white/[0.06]" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <CountUp
                  to={scheduledBookingsCount}
                  duration={0.8}
                  className="font-instrument-serif text-3xl leading-none tabular-nums text-[#fafafa]"
                />
                <span className="text-xs text-neutral-400">sesi terjadwal</span>
              </div>
            )}
            <p className="font-mono text-[11px] text-neutral-500">
              {publishedBlogs} blog · {activeAchievements} prestasi ·{" "}
              {activeCommunities} komunitas
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Row 2: 14-Day Order Chart + Catalog Distribution (dashboard-3 widgets) */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 14-Day Activity Bar Chart */}
        <section className={`${RB_PANEL} lg:col-span-7`}>
          <div className={RB_PANEL_HEAD}>
            <div>
              <h2 className="text-sm font-medium text-[#fafafa]">
                Aktivitas Pesanan (14 Hari Terakhir)
              </h2>
              <p className="text-xs text-neutral-400">
                {activeHoverDay
                  ? `${activeHoverDay.label}: ${activeHoverDay.count} order · ${fmtCurrency(activeHoverDay.revenue)}`
                  : "Tren order masuk harian"}
              </p>
            </div>

            <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] p-0.5">
              {[
                { key: "count", label: "Order" },
                { key: "revenue", label: "Nominal" },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setChartMetric(m.key)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    chartMetric === m.key
                      ? "bg-[#1f1d2d] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`${RB_PANEL_BODY} justify-between gap-4 p-4 sm:p-5`}>
            {loading ? (
              <div className="h-56 animate-pulse rounded-lg bg-white/[0.04]" />
            ) : (
              <>
                <div className="flex flex-1 gap-3 pt-2">
                  {/* Left Y-axis ticks */}
                  <div className="flex flex-col justify-between pb-6 text-right font-mono text-[10px] tabular-nums text-neutral-500">
                    <span>
                      {chartMetric === "revenue"
                        ? fmtCompactRp(maxBarValue)
                        : maxBarValue}
                    </span>
                    <span>
                      {chartMetric === "revenue"
                        ? fmtCompactRp(Math.round(maxBarValue / 2))
                        : Number.isInteger(maxBarValue / 2)
                          ? maxBarValue / 2
                          : (maxBarValue / 2).toFixed(1)}
                    </span>
                    <span>0</span>
                  </div>

                  {/* Chart Area + Gridlines + Bar Top Values + Day Numbers */}
                  <div className="relative flex flex-1 flex-col justify-end">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between"
                    >
                      <div className="border-t border-dashed border-white/[0.06]" />
                      <div className="border-t border-dashed border-white/[0.06]" />
                      <div className="border-t border-white/[0.08]" />
                    </div>

                    <div className="relative z-10 flex h-44 items-end gap-1.5 sm:gap-2">
                      {series14.map((d, idx) => {
                        const val =
                          chartMetric === "revenue" ? d.revenue : d.count;
                        const heightPct =
                          val > 0
                            ? Math.max(12, Math.round((val / maxBarValue) * 100))
                            : 3;
                        const isActive = hoveredBarIdx === idx;
                        const topLabel =
                          val > 0
                            ? chartMetric === "revenue"
                              ? fmtCompactRp(val)
                              : val
                            : "";

                        return (
                          <button
                            key={d.date}
                            type="button"
                            onMouseEnter={() => setHoveredBarIdx(idx)}
                            onMouseLeave={() => setHoveredBarIdx(null)}
                            aria-label={`${d.label}: ${d.count} order`}
                            className="group relative flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end"
                          >
                            <div className="flex h-full w-full flex-col items-center justify-end">
                              {topLabel !== "" && (
                                <span
                                  className={`mb-1 font-mono text-[10px] font-semibold tabular-nums leading-none transition-colors ${
                                    isActive
                                      ? "text-[#fafafa]"
                                      : "text-[#e9e0ff]/85"
                                  }`}
                                >
                                  {topLabel}
                                </span>
                              )}
                              <span
                                className={`block w-full rounded-t-md transition-all duration-200 ${
                                  val > 0
                                    ? isActive
                                      ? "bg-[#B19EEF] shadow-[0_0_16px_rgba(177,158,239,0.5)]"
                                      : "bg-gradient-to-t from-[#5d47b8] to-[#B19EEF]"
                                    : "bg-white/[0.07] group-hover:bg-white/[0.15]"
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Bottom Day-of-Month Axis */}
                    <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
                      {series14.map((d, idx) => {
                        const isToday = idx === series14.length - 1;
                        const isActive = hoveredBarIdx === idx;
                        return (
                          <span
                            key={d.date}
                            className={`min-w-0 flex-1 text-center font-mono text-[10px] tabular-nums ${
                              isToday || isActive
                                ? "font-semibold text-[#B19EEF]"
                                : "text-neutral-500"
                            }`}
                          >
                            {d.date.slice(8, 10)}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 3-Column Summary Footer Strip */}
                <div className="grid grid-cols-3 divide-x divide-white/[0.07] rounded-lg border border-white/[0.07] bg-[#111116]">
                  <div className="px-3 py-2.5">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      Total 14 Hari
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold tabular-nums text-[#fafafa]">
                      {total14Orders} order
                    </span>
                    <span className="block truncate font-mono text-[10px] text-neutral-400">
                      {fmtCurrency(total14Revenue)}
                    </span>
                  </div>
                  <div className="px-3 py-2.5">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      Puncak Harian
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold text-[#B19EEF]">
                      {peakDay ? peakDay.label : "—"}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-neutral-400">
                      {peakDay
                        ? `${peakDay.count} order · ${fmtCompactRp(peakDay.revenue)}`
                        : "Belum ada transaksi"}
                    </span>
                  </div>
                  <div className="px-3 py-2.5">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      Rata-rata Order
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold tabular-nums text-[#fafafa]">
                      {fmtCurrency(avgOrderValue)}
                    </span>
                    <span className="block font-mono text-[10px] text-neutral-400">
                      {paidOrders.length} transaksi lunas
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Catalog Distribution */}
        <section className={`${RB_PANEL} lg:col-span-5`}>
          <div className={RB_PANEL_HEAD}>
            <div>
              <h2 className="text-sm font-medium text-[#fafafa]">
                Distribusi Katalog
              </h2>
              <p className="text-xs text-neutral-400">
                Komposisi paket kelas &amp; kategori buku
              </p>
            </div>
          </div>

          <div className={`${RB_PANEL_BODY} justify-between p-4 sm:p-5`}>
            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Jalur Kelas Aktif ({activeCourses})
              </p>
              {courseByType.map((c) => {
                const pct = Math.round((c.count / totalCourses) * 100);
                return (
                  <div key={c.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-neutral-200">
                        {c.label}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-400">
                        {c.count} paket
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7e64e6] to-[#B19EEF]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-white/[0.07] pt-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                Kategori Buku ({data.books.length})
              </p>
              <div className="divide-y divide-white/[0.06]">
                {bookByCat.map((b) => {
                  const pct = data.books.length
                    ? Math.round((b.count / data.books.length) * 100)
                    : 0;
                  return (
                    <div
                      key={b.label}
                      className="flex items-center justify-between py-1.5 text-xs"
                    >
                      <span className="text-neutral-300">{b.label}</span>
                      <span className="font-mono tabular-nums text-neutral-400">
                        {b.count} buku ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: User Composition Pie/Donut Chart & Member Activity */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Donut Chart: Komposisi Pengguna */}
        <section className={`${RB_PANEL} lg:col-span-5`}>
          <div className={RB_PANEL_HEAD}>
            <div>
              <h2 className="text-sm font-medium text-[#fafafa]">
                Komposisi Pengguna
              </h2>
              <p className="text-xs text-neutral-400">
                Segmentasi akun member terdaftar &amp; pembeli
              </p>
            </div>
            <a href="/admin/users" className={`${RB_SECONDARY_BTN} h-8`}>
              <span>Detail</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className={`${RB_PANEL_BODY} justify-between gap-4 p-4 sm:p-5`}>
            {loading ? (
              <div className="h-44 animate-pulse rounded-lg bg-white/[0.04]" />
            ) : (
              <>
                <MemberDonutChart
                  segments={memberStats.segments}
                  totalMembers={memberStats.totalMembers}
                />

                <div className="grid grid-cols-2 divide-x divide-white/[0.07] rounded-lg border border-white/[0.07] bg-[#111116]">
                  <div className="px-3 py-2">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      Aktif (30 Hari)
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold tabular-nums text-emerald-300">
                      {memberStats.active30d} member login
                    </span>
                  </div>
                  <div className="px-3 py-2">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      Pendaftar Baru
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold tabular-nums text-[#B19EEF]">
                      +{memberStats.new7d} dalam 7 hari
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Member List Panel */}
        <section className={`${RB_PANEL} lg:col-span-7`}>
          <div className={RB_PANEL_HEAD}>
            <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] p-0.5">
              {[
                { key: "recent", label: "Member Terbaru" },
                { key: "top", label: "Top Pembeli" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setMemberListTab(t.key)}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition ${
                    memberListTab === t.key
                      ? "bg-[#1f1d2d] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <a href="/admin/users" className={`${RB_SECONDARY_BTN} h-8`}>
              <span>Semua Pengguna</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className={RB_PANEL_BODY}>
            {loading ? (
              <div className="space-y-2 p-4">
                <div className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
                <div className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
                <div className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
              </div>
            ) : displayedMembers.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
                <UserCheck className="mb-2 h-7 w-7 text-neutral-600" />
                <p className="text-xs font-medium text-neutral-300">
                  Belum ada member yang mendaftar
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {displayedMembers.map((u) => {
                  const isVerified = Boolean(u.email_confirmed_at);
                  const isBuyer = (u.verified_orders_count || 0) > 0;
                  return (
                    <div
                      key={u.user_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-xs font-semibold uppercase text-[#d8ccff]">
                          {(u.full_name || u.email || "M")[0]}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-[#fafafa]">
                              {u.full_name}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[9px] font-medium ${
                                !isVerified
                                  ? "border-amber-400/35 bg-amber-400/10 text-amber-200"
                                  : isBuyer
                                    ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
                                    : "border-sky-400/35 bg-sky-400/10 text-sky-200"
                              }`}
                            >
                              {!isVerified
                                ? "Pending Email"
                                : isBuyer
                                  ? "Pembeli"
                                  : "Terverifikasi"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                            {u.email}
                            {u.phone ? ` · ${u.phone}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-xs font-semibold tabular-nums text-[#fafafa]">
                          {Number(u.total_spent) > 0
                            ? fmtCurrency(u.total_spent)
                            : `${u.orders_count || 0} order · ${u.bookings_count || 0} sesi`}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-neutral-500">
                          Daftar {fmtDate(u.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Row 4: CMS Module Directory (Hairline Grid) */}
      <section className={`${RB_PANEL} mb-5`}>
        <div className={RB_PANEL_HEAD}>
          <div>
            <h2 className="text-sm font-medium text-[#fafafa]">
              Direktori Modul CMS
            </h2>
            <p className="text-xs text-neutral-400">
              Akses cepat ke seluruh pengelola konten website Dziths Chess.
            </p>
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="grid grid-cols-1 gap-px bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-3">
            {moduleCards.map(({ label, href, icon: Icon, total, sub }) => (
              <a
                key={href}
                href={href}
                className="group flex items-center justify-between gap-3 bg-[#0a0a0e] p-4 transition-colors hover:bg-[#12121a]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#14141d] text-[#B19EEF] transition-colors group-hover:border-[#B19EEF]/40">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#fafafa]">
                        {label}
                      </span>
                      <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-neutral-300">
                        {loading ? "…" : total}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-neutral-400">
                      {sub}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-neutral-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#B19EEF]" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Row 4: Dedicated Jadwal Mengajar & Testimoni Pembeli Panels */}
      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Jadwal Mengajar Terdekat */}
        <section className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-medium text-[#fafafa]">
                Jadwal Mengajar Terdekat
              </h2>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[#B19EEF]/30 bg-[#B19EEF]/15 px-1.5 font-mono text-[11px] tabular-nums text-[#d8ccff]">
                {loading ? "…" : scheduledBookingsCount}
              </span>
            </div>
            <a href="/admin/schedule" className={`${RB_SECONDARY_BTN} h-8`}>
              <span>Kelola Jadwal</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className={RB_PANEL_BODY}>
            {loading ? (
              <div className="space-y-2 p-4">
                <div className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
                <div className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
                <div className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
              </div>
            ) : upcomingSchedules.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
                <CalendarDays className="mb-2 h-7 w-7 text-neutral-600" />
                <p className="text-xs font-medium text-neutral-300">
                  Belum ada sesi mengajar yang terjual / terjadwal
                </p>
                <a
                  href="/admin/schedule"
                  className={`${RB_SECONDARY_BTN} mt-3 h-8`}
                >
                  <span>Buka Kalender Pelatih</span>
                </a>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {upcomingSchedules.map((b) => {
                  const slot = b.coach_slots;
                  const badgeParts = getDateBadgeParts(slot.slot_date);
                  const isOffline = slot.mode === "offline";
                  return (
                    <div
                      key={b.id}
                      className="flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.02]"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="w-12 shrink-0 rounded-lg border border-white/[0.08] bg-[#14141c] py-1.5 text-center">
                          <p className="font-mono text-[9px] font-medium text-[#B19EEF]">
                            {badgeParts.weekday}
                          </p>
                          <p className="font-instrument-serif text-xl leading-none tabular-nums text-[#fafafa]">
                            {badgeParts.day}
                          </p>
                          <p className="mt-0.5 font-mono text-[9px] text-neutral-400">
                            {badgeParts.month}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-xs font-semibold capitalize text-[#fafafa]">
                              {b.course_title}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-neutral-300">
                              {isOffline ? (
                                <MapPin className="h-2.5 w-2.5 text-[#B19EEF]" />
                              ) : (
                                <Video className="h-2.5 w-2.5 text-[#B19EEF]" />
                              )}
                              {isOffline ? "Tatap Muka" : "Online"}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-neutral-300">
                            {b.student_name}
                            {b.student_phone ? ` · ${b.student_phone}` : ""}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-neutral-500">
                            {formatDateId(slot.slot_date)} ·{" "}
                            {formatTimeShort(slot.start_time)} –{" "}
                            {formatTimeShort(slot.end_time)} WIB
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#e9e0ff]">
                        Terjadwal
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Testimoni Pembeli Terbaru */}
        <section className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-medium text-[#fafafa]">
                Testimoni Pembeli Terbaru
              </h2>
              <span className="inline-flex h-5 items-center gap-1 rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 font-mono text-[11px] tabular-nums text-amber-200">
                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                {avgRating} · {loading ? "…" : data.reviews.length}
              </span>
            </div>
            <a href="/admin/reviews" className={`${RB_SECONDARY_BTN} h-8`}>
              <span>Kelola Testimoni</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className={RB_PANEL_BODY}>
            {loading ? (
              <div className="space-y-2 p-4">
                <div className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
                <div className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
                <div className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
              </div>
            ) : data.reviews.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
                <Star className="mb-2 h-7 w-7 text-neutral-600" />
                <p className="text-xs font-medium text-neutral-300">
                  Belum ada testimoni pembeli yang masuk
                </p>
                <p className="mt-1 text-[11px] text-neutral-500">
                  Testimoni dari pembeli kelas &amp; e-book terverifikasi akan
                  otomatis muncul di sini.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {data.reviews.slice(0, 5).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.02]"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-xs font-semibold uppercase text-[#d8ccff]">
                        {(r.reviewer_name || "M")[0]}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#fafafa]">
                            {r.reviewer_name}
                          </span>
                          {r.reviewer_rating_label && (
                            <span className="font-mono text-[10px] text-[#B19EEF]">
                              · {r.reviewer_rating_label}
                            </span>
                          )}
                          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-neutral-300">
                            {r.item_type === "course" ? "Kelas" : "Buku"}
                          </span>
                          {r.item_title && (
                            <span className="truncate rounded bg-[#B19EEF]/15 px-1.5 py-0.5 text-[10px] capitalize text-[#d8ccff]">
                              {r.item_title}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="inline-flex items-center gap-0.5">
                            {Array.from({ length: 5 }, (_, idx) => (
                              <Star
                                key={idx}
                                className={`h-3 w-3 ${
                                  idx < r.rating
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-neutral-700"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-mono text-[10px] text-amber-200">
                            {r.rating}/5
                          </span>
                          <span
                            className={`ml-1 rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${
                              r.is_visible
                                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                                : "border-white/10 bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            {r.is_visible ? "Tampil" : "Disembunyikan"}
                          </span>
                        </div>

                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-300">
                          &ldquo;{r.comment}&rdquo;
                        </p>
                      </div>
                    </div>

                    {r.image_url && (
                      <a
                        href={r.image_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                        title="Lihat foto testimoni"
                      >
                        <img
                          src={r.image_url}
                          alt={r.reviewer_name}
                          className="h-11 w-14 rounded-lg border border-white/10 object-cover transition hover:opacity-85"
                        />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Row 5: Recent Orders & Recent Blogs */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Recent Orders */}
        <section className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div>
              <h2 className="text-sm font-medium text-[#fafafa]">
                Pesanan Terbaru
              </h2>
              <p className="text-xs text-neutral-400">
                5 transaksi terakhir yang masuk
              </p>
            </div>
            <a href="/admin/orders" className={`${RB_SECONDARY_BTN} h-8`}>
              <span>Semua Pesanan</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className={RB_PANEL_BODY}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.07] bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    <th className="px-4 py-2.5 font-medium">Order</th>
                    <th className="px-4 py-2.5 font-medium">Pelanggan</th>
                    <th className="px-4 py-2.5 font-medium text-right">Total</th>
                    <th className="px-4 py-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="p-4">
                        <div className="h-24 animate-pulse rounded-lg bg-white/[0.04]" />
                      </td>
                    </tr>
                  ) : data.orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-neutral-500"
                      >
                        Belum ada pesanan masuk.
                      </td>
                    </tr>
                  ) : (
                    data.orders.slice(0, 5).map((o) => {
                      const st =
                        DARK_ORDER_STATUS[o.status] || DARK_ORDER_STATUS.pending;
                      return (
                        <tr
                          key={o.id}
                          className="transition-colors hover:bg-white/[0.02]"
                        >
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="font-mono font-semibold text-[#d8ccff]">
                              {o.order_code}
                            </span>
                            <div className="mt-0.5 text-[11px] text-neutral-500">
                              {fmtDate(o.created_at)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#fafafa]">
                              {o.customer_name}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {o.phone}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#fafafa]">
                            {fmtCurrency(o.total_amount)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${st.cls}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                              />
                              {st.label}
                            </span>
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

        {/* Recent Blogs */}
        <section className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div>
              <h2 className="text-sm font-medium text-[#fafafa]">
                Artikel Blog Terbaru
              </h2>
              <p className="text-xs text-neutral-400">
                Konten edukasi &amp; berita catur terakhir
              </p>
            </div>
            <a href="/admin/blogs" className={`${RB_SECONDARY_BTN} h-8`}>
              <span>Kelola Blog</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className={RB_PANEL_BODY}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.07] bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    <th className="px-4 py-2.5 font-medium">Judul</th>
                    <th className="px-4 py-2.5 font-medium">Kategori</th>
                    <th className="px-4 py-2.5 font-medium text-right">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {loading ? (
                    <tr>
                      <td colSpan={3} className="p-4">
                        <div className="h-24 animate-pulse rounded-lg bg-white/[0.04]" />
                      </td>
                    </tr>
                  ) : data.blogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-8 text-center text-neutral-500"
                      >
                        Belum ada artikel blog.
                      </td>
                    </tr>
                  ) : (
                    data.blogs.slice(0, 5).map((b) => (
                      <tr
                        key={b.id}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="max-w-[260px] px-4 py-3">
                          <div className="truncate font-medium text-[#fafafa]">
                            {b.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-neutral-500">
                            <Clock className="h-3 w-3" /> {b.read_time} mnt ·{" "}
                            {fmtDate(b.published_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-neutral-400">
                          {b.category}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              b.is_published
                                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                                : "border-white/10 bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {b.is_published ? "Published" : "Draft"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
