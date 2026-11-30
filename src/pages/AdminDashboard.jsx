import { useEffect, useState } from "react";
import {
  GraduationCap,
  BookOpen,
  ShoppingBag,
  Newspaper,
  Medal,
  Users,
  HelpCircle,
  Wallet,
  ArrowUpRight,
  Clock,
  CheckCircle2,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import { TableSkeleton } from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import { CLASS_TYPES } from "../hooks/useCourseDataFixed";
import { ORDER_STATUS } from "./AdminOrders";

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

const fmtCurrency = (n) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

const Card = ({ className = "", children }) => (
  <div className={`bg-white rounded-3xl p-5 sm:p-6 shadow-sm ${className}`}>
    {children}
  </div>
);

const makeHatch = (from, to) => ({
  background: `repeating-linear-gradient(135deg, rgba(255,255,255,.12) 0 2px, transparent 2px 8px), linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
});

const CARD_THEMES = {
  orange: makeHatch("#FF7A33", "#D9410D"),
  blue: makeHatch("#3B82F6", "#1D4ED8"),
  emerald: makeHatch("#10B981", "#047857"),
  violet: makeHatch("#8B5CF6", "#5B21B6"),
};

const BAR_COLORS = [
  makeHatch("#FF7A33", "#D9410D"),
  makeHatch("#3B82F6", "#1D4ED8"),
  makeHatch("#10B981", "#047857"),
  makeHatch("#8B5CF6", "#5B21B6"),
];

const AdminDashboard = () => {
  const [data, setData] = useState({
    orders: [],
    courses: [],
    books: [],
    blogs: [],
    achievements: [],
    communities: [],
    faqs: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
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
    ]).then(([orders, courses, books, blogs, achievements, communities, faqs]) => {
      setData({
        orders: orders.data || [],
        courses: courses.data || [],
        books: books.data || [],
        blogs: blogs.data || [],
        achievements: achievements.data || [],
        communities: communities.data || [],
        faqs: faqs.data || [],
      });
      setLoading(false);
    });
  }, []);

  // Ringkasan Pesanan & Pendapatan
  const paidOrders = data.orders.filter(
    (o) => o.status === "paid" || o.status === "completed",
  );
  const pendingOrders = data.orders.filter((o) => o.status === "pending");
  const cancelledOrders = data.orders.filter((o) => o.status === "cancelled");

  const confirmedRevenue = paidOrders.reduce(
    (s, o) => s + (o.total_amount || 0),
    0,
  );
  const pendingRevenue = pendingOrders.reduce(
    (s, o) => s + (o.total_amount || 0),
    0,
  );

  // Ringkasan Katalog & Konten
  const activeCourses = data.courses.filter((c) => c.is_active).length;
  const activeBooks = data.books.filter((b) => b.is_active).length;
  const publishedBlogs = data.blogs.filter((b) => b.is_published).length;
  const activeAchievements = data.achievements.filter((a) => a.is_active).length;
  const activeCommunities = data.communities.filter((c) => c.is_active).length;
  const activeFaqs = data.faqs.filter((f) => f.is_active).length;

  // Rincian Kategori Buku
  const bookByCat = [
    { label: "Opening", color: "bg-blue-500" },
    { label: "Middlegame", color: "bg-emerald-500" },
    { label: "Endgame", color: "bg-violet-500" },
  ].map((cat) => ({
    ...cat,
    count: data.books.filter((b) => b.category === cat.label).length,
  }));

  // Rincian Kelas per Tipe
  const courseByType = CLASS_TYPES.map((t) => ({
    label: t.value,
    count: data.courses.filter((c) => c.class_type === t.value).length,
  }));
  const maxCourseType = Math.max(1, ...courseByType.map((c) => c.count));

  const moduleCards = [
    {
      label: "Pesanan",
      href: "/admin/orders",
      icon: ShoppingBag,
      total: data.orders.length,
      sub: `${pendingOrders.length} menunggu verifikasi`,
      bg: "bg-orange-50/90 border-orange-200/80 hover:border-orange-400",
      iconBg: "bg-gradient-to-br from-orange-500 to-red-600 text-white",
      badge: "bg-orange-200/70 text-orange-900",
    },
    {
      label: "Kelas",
      href: "/admin/courses",
      icon: GraduationCap,
      total: data.courses.length,
      sub: `${activeCourses} aktif • ${data.courses.length - activeCourses} draft`,
      bg: "bg-blue-50/90 border-blue-200/80 hover:border-blue-400",
      iconBg: "bg-gradient-to-br from-blue-500 to-indigo-600 text-white",
      badge: "bg-blue-200/70 text-blue-900",
    },
    {
      label: "Buku",
      href: "/admin/books",
      icon: BookOpen,
      total: data.books.length,
      sub: `${activeBooks} aktif • ${data.books.length - activeBooks} draft`,
      bg: "bg-emerald-50/90 border-emerald-200/80 hover:border-emerald-400",
      iconBg: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white",
      badge: "bg-emerald-200/70 text-emerald-900",
    },
    {
      label: "Artikel Blog",
      href: "/admin/blogs",
      icon: Newspaper,
      total: data.blogs.length,
      sub: `${publishedBlogs} tayang • ${data.blogs.length - publishedBlogs} draft`,
      bg: "bg-violet-50/90 border-violet-200/80 hover:border-violet-400",
      iconBg: "bg-gradient-to-br from-violet-500 to-purple-600 text-white",
      badge: "bg-violet-200/70 text-violet-900",
    },
    {
      label: "Prestasi",
      href: "/admin/achievements",
      icon: Medal,
      total: data.achievements.length,
      sub: `${activeAchievements} ditampilkan di Home`,
      bg: "bg-amber-50/90 border-amber-200/80 hover:border-amber-400",
      iconBg: "bg-gradient-to-br from-amber-500 to-yellow-600 text-white",
      badge: "bg-amber-200/70 text-amber-900",
    },
    {
      label: "Komunitas",
      href: "/admin/communities",
      icon: Users,
      total: data.communities.length,
      sub: `${activeCommunities} platform aktif`,
      bg: "bg-sky-50/90 border-sky-200/80 hover:border-sky-400",
      iconBg: "bg-gradient-to-br from-sky-500 to-cyan-600 text-white",
      badge: "bg-sky-200/70 text-sky-900",
    },
    {
      label: "FAQ & Kontak",
      href: "/admin/settings",
      icon: HelpCircle,
      total: data.faqs.length,
      sub: `${activeFaqs} pertanyaan ditampilkan`,
      bg: "bg-rose-50/90 border-rose-200/80 hover:border-rose-400",
      iconBg: "bg-gradient-to-br from-rose-500 to-pink-600 text-white",
      badge: "bg-rose-200/70 text-rose-900",
    },
  ];

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold">{greeting()}, Admin</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Ringkasan lengkap transaksi, katalog produk, dan seluruh konten website
          Dziths Chess.
        </p>
      </div>

      {/* Baris 1: 4 Kartu Metrik Berwarna */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {/* 1. Pendapatan Terverifikasi (Oranye) */}
        <div
          className="rounded-3xl p-5 sm:p-6 text-white shadow-sm flex flex-col justify-between"
          style={CARD_THEMES.orange}
        >
          <div className="flex justify-between items-start">
            <span className="text-sm font-semibold text-white">
              Pendapatan Terverifikasi
            </span>
            <span className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-white" />
            </span>
          </div>
          {loading ? (
            <div className="animate-pulse bg-white/30 rounded-xl w-40 h-9 my-4" />
          ) : (
            <div className="text-2xl sm:text-3xl font-extrabold my-4 tracking-tight text-white">
              {fmtCurrency(confirmedRevenue)}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium bg-black/20 rounded-xl px-3 py-2 text-white">
            <span>{paidOrders.length} lunas</span>
            <span>Pending: {fmtCurrency(pendingRevenue)}</span>
          </div>
        </div>

        {/* 2. Total Pesanan (Biru Royal) */}
        <div
          className="rounded-3xl p-5 sm:p-6 text-white shadow-sm flex flex-col justify-between"
          style={CARD_THEMES.blue}
        >
          <div className="flex justify-between items-start">
            <span className="text-sm font-semibold text-white">
              Total Pesanan
            </span>
            <a
              href="/admin/orders"
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center transition"
              title="Kelola Pesanan"
            >
              <ArrowUpRight className="w-4 h-4 text-white" />
            </a>
          </div>
          {loading ? (
            <div className="animate-pulse bg-white/30 rounded-xl w-20 h-9 my-4" />
          ) : (
            <div className="text-3xl font-extrabold my-4 text-white">
              {data.orders.length}{" "}
              <span className="text-sm font-medium opacity-85">order</span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 text-xs font-medium bg-black/20 rounded-xl px-3 py-2 text-white">
            <div>
              <span className="opacity-75 block text-[11px]">Pending</span>
              <span className="font-bold">{pendingOrders.length}</span>
            </div>
            <div>
              <span className="opacity-75 block text-[11px]">Lunas</span>
              <span className="font-bold">{paidOrders.length}</span>
            </div>
            <div>
              <span className="opacity-75 block text-[11px]">Batal</span>
              <span className="font-bold">{cancelledOrders.length}</span>
            </div>
          </div>
        </div>

        {/* 3. Total Katalog Produk (Hijau Emerald) */}
        <div
          className="rounded-3xl p-5 sm:p-6 text-white shadow-sm flex flex-col justify-between"
          style={CARD_THEMES.emerald}
        >
          <div className="flex justify-between items-start">
            <span className="text-sm font-semibold text-white">
              Total Katalog Produk
            </span>
            <span className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-white" />
            </span>
          </div>
          {loading ? (
            <div className="animate-pulse bg-white/30 rounded-xl w-24 h-9 my-4" />
          ) : (
            <div className="text-3xl font-extrabold my-4 text-white">
              {data.courses.length + data.books.length}{" "}
              <span className="text-sm font-medium opacity-85">item</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-xs font-medium bg-black/20 rounded-xl px-3 py-2 text-white">
            <a href="/admin/courses" className="hover:underline">
              <span className="opacity-75 block text-[11px]">Paket Kelas</span>
              <span className="font-bold">
                {activeCourses}/{data.courses.length} aktif
              </span>
            </a>
            <a href="/admin/books" className="hover:underline">
              <span className="opacity-75 block text-[11px]">Katalog Buku</span>
              <span className="font-bold">
                {activeBooks}/{data.books.length} aktif
              </span>
            </a>
          </div>
        </div>

        {/* 4. Artikel & Prestasi (Ungu Violet) */}
        <div
          className="rounded-3xl p-5 sm:p-6 text-white shadow-sm flex flex-col justify-between"
          style={CARD_THEMES.violet}
        >
          <div className="flex justify-between items-start">
            <span className="text-sm font-semibold text-white">
              Konten & Komunitas
            </span>
            <span className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <Newspaper className="w-4 h-4 text-white" />
            </span>
          </div>
          {loading ? (
            <div className="animate-pulse bg-white/30 rounded-xl w-24 h-9 my-4" />
          ) : (
            <div className="text-3xl font-extrabold my-4 text-white">
              {publishedBlogs + activeAchievements + activeCommunities}{" "}
              <span className="text-sm font-medium opacity-85">tayang</span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 text-xs font-medium bg-black/20 rounded-xl px-3 py-2 text-white">
            <a href="/admin/blogs" className="hover:underline">
              <span className="opacity-75 block text-[11px]">Blog</span>
              <span className="font-bold">{publishedBlogs}</span>
            </a>
            <a href="/admin/achievements" className="hover:underline">
              <span className="opacity-75 block text-[11px]">Prestasi</span>
              <span className="font-bold">{activeAchievements}</span>
            </a>
            <a href="/admin/communities" className="hover:underline">
              <span className="opacity-75 block text-[11px]">Komunitas</span>
              <span className="font-bold">{activeCommunities}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Baris 2: Pintasan Seluruh Modul Berwarna + Grafik Distribusi */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-lg">Ringkasan Modul CMS</h2>
              <p className="text-xs text-neutral-500">
                Klik modul untuk langsung mengelola datanya
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {moduleCards.map(
              ({ label, href, icon: Icon, total, sub, bg, iconBg, badge }) => (
                <a
                  key={href}
                  href={href}
                  className={`group flex items-center justify-between p-3.5 rounded-2xl border transition hover:shadow-sm ${bg}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${iconBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="font-semibold text-sm text-neutral-900 flex items-center gap-2">
                        {label}
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${badge}`}
                        >
                          {loading ? "…" : total}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-600 mt-0.5">
                        {sub}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-500 group-hover:text-neutral-900 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </a>
              ),
            )}
          </div>
        </Card>

        {/* Distribusi Kelas & Buku */}
        <Card className="flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-lg">Distribusi Katalog</h2>
            <p className="text-xs text-neutral-500 mb-4">
              Komposisi paket kelas & kategori buku
            </p>

            {/* Grafik Batang Kelas per Tipe */}
            <div className="flex items-end justify-between gap-3 h-32 border-b border-dashed border-neutral-200 px-1">
              {courseByType.map((b, i) => (
                <div
                  key={b.label}
                  className="flex-1 flex flex-col items-center justify-end h-full"
                >
                  <span className="text-xs font-semibold mb-1">{b.count}</span>
                  <div
                    className="w-full rounded-lg shadow-xs"
                    style={{
                      height: `${(b.count / maxCourseType) * 80}%`,
                      minHeight: 8,
                      ...BAR_COLORS[i % BAR_COLORS.length],
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between gap-3 mt-1.5 mb-5">
              {courseByType.map((b) => (
                <span
                  key={b.label}
                  className="flex-1 text-center text-[11px] text-neutral-500 capitalize"
                >
                  {b.label}
                </span>
              ))}
            </div>
          </div>

          {/* Breakdown Kategori Buku */}
          <div className="space-y-2.5 pt-3 border-t border-neutral-100">
            <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Buku per Kategori ({data.books.length})
            </div>
            {bookByCat.map((b) => {
              const pct = data.books.length
                ? Math.round((b.count / data.books.length) * 100)
                : 0;
              return (
                <div key={b.label} className="text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-neutral-700">
                      {b.label}
                    </span>
                    <span className="text-neutral-500">
                      {b.count} buku ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${b.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Baris 3: Pesanan Terbaru & Artikel Blog Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tabel Pesanan Terbaru */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-lg">Pesanan Terbaru</h2>
              <p className="text-xs text-neutral-500">
                5 transaksi terakhir yang masuk
              </p>
            </div>
            <a
              href="/admin/orders"
              className="flex items-center gap-1 text-xs font-semibold bg-neutral-900 text-white rounded-full px-3.5 py-2 hover:bg-neutral-700"
            >
              Semua Pesanan <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-neutral-500 bg-neutral-50">
                <tr>
                  <th className="p-2.5 rounded-l-xl font-medium">Order</th>
                  <th className="p-2.5 font-medium">Pelanggan</th>
                  <th className="p-2.5 font-medium">Total</th>
                  <th className="p-2.5 rounded-r-xl font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton cols={4} rows={4} />
                ) : data.orders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-neutral-400">
                      Belum ada pesanan masuk.
                    </td>
                  </tr>
                ) : (
                  data.orders.slice(0, 5).map((o) => {
                    const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending;
                    return (
                      <tr
                        key={o.id}
                        className="border-b border-neutral-100 last:border-0"
                      >
                        <td className="p-2.5">
                          <div className="font-mono text-xs font-semibold">
                            {o.order_code}
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            {fmtDate(o.created_at)}
                          </div>
                        </td>
                        <td className="p-2.5">
                          <div className="font-medium">{o.customer_name}</div>
                          <div className="text-xs text-neutral-400">
                            {o.phone}
                          </div>
                        </td>
                        <td className="p-2.5 font-semibold text-[#F4622A]">
                          {fmtCurrency(o.total_amount)}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${st.badge}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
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
        </Card>

        {/* Tabel Artikel Blog Terbaru */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-lg">Artikel Blog Terbaru</h2>
              <p className="text-xs text-neutral-500">
                Konten edukasi & berita catur terakhir
              </p>
            </div>
            <a
              href="/admin/blogs"
              className="flex items-center gap-1 text-xs font-semibold bg-neutral-900 text-white rounded-full px-3.5 py-2 hover:bg-neutral-700"
            >
              Kelola Blog <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-neutral-500 bg-neutral-50">
                <tr>
                  <th className="p-2.5 rounded-l-xl font-medium">Judul</th>
                  <th className="p-2.5 font-medium">Kategori</th>
                  <th className="p-2.5 font-medium">Tanggal</th>
                  <th className="p-2.5 rounded-r-xl font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton cols={4} rows={4} />
                ) : data.blogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-neutral-400">
                      Belum ada artikel blog.
                    </td>
                  </tr>
                ) : (
                  data.blogs.slice(0, 5).map((b) => (
                    <tr
                      key={b.id}
                      className="border-b border-neutral-100 last:border-0"
                    >
                      <td className="p-2.5 max-w-[220px]">
                        <div className="font-medium line-clamp-1">{b.title}</div>
                        <div className="text-[11px] text-neutral-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {b.read_time} mnt baca
                        </div>
                      </td>
                      <td className="p-2.5 text-xs text-neutral-600">
                        {b.category}
                      </td>
                      <td className="p-2.5 text-xs text-neutral-500">
                        {fmtDate(b.published_at)}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            b.is_published
                              ? "bg-green-100 text-green-700"
                              : "bg-neutral-100 text-neutral-500"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {b.is_published ? "Published" : "Draft"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
