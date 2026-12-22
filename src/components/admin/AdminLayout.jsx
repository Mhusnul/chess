import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Medal,
  Menu,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingBag,
  Star,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import ChessPieceMiniIcon from "../reactbits/ChessPieceMiniIcon";
import { supabase } from "../../utils/supabase";
import { isAdmin } from "../../utils/adminAuth";

const NAV_GROUPS = [
  {
    label: "Utama",
    items: [
      { label: "Overview", href: "/admin", icon: LayoutDashboard },
      { label: "Pesanan", href: "/admin/orders", icon: ShoppingBag, countKey: "pendingOrders" },
      { label: "Jadwal", href: "/admin/schedule", icon: CalendarDays, countKey: "scheduledBookings" },
      { label: "Jurnal Latihan", href: "/admin/journals", icon: ClipboardList },
      { label: "Pengguna", href: "/admin/users", icon: UserCheck, countKey: "totalMembers" },
    ],
  },
  {
    label: "Katalog & Ulasan",
    items: [
      { label: "Kelas", href: "/admin/courses", icon: GraduationCap },
      { label: "Buku", href: "/admin/books", icon: BookOpen },
      { label: "Testimoni", href: "/admin/reviews", icon: Star },
    ],
  },
  {
    label: "Konten & Web",
    items: [
      { label: "Blog", href: "/admin/blogs", icon: Newspaper },
      { label: "Prestasi", href: "/admin/achievements", icon: Medal },
      { label: "Komunitas", href: "/admin/communities", icon: Users },
      { label: "Pengaturan", href: "/admin/settings", icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label })),
);

const SECONDARY_LINKS = [
  { label: "Lihat Website", href: "/", icon: ExternalLink, external: true },
  { label: "Akun Member", href: "/account", icon: User, external: false },
];

const SIDEBAR_STORAGE_KEY = "dziths-admin-sidebar-collapsed";

// Cache sesi admin & hitungan badge di memori agar pindah menu instan tanpa kedip
let cachedAdminUser = null;
let cachedNavCounts = { pendingOrders: 0, scheduledBookings: 0, totalMembers: 0, ts: 0 };

export const navigateTo = (href) => {
  if (window.location.pathname === href) return;
  window.history.pushState({}, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

const SidebarContent = ({
  path,
  collapsed,
  counts,
  onCloseMobile,
  onToggleCollapse,
}) => {
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0f0f15] text-[#fafafa]">
      {/* Brand Row */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-white/[0.08] ${
          collapsed ? "justify-center px-2" : "justify-between gap-2 px-3.5"
        }`}
      >
        <a
          href="/admin"
          className={`flex min-w-0 items-center gap-2.5 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <div className="h-8 w-8 shrink-0">
            <ChessPieceMiniIcon piece="king" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate font-instrument-serif text-lg leading-none text-[#fafafa]">
                Dziths CMS
              </span>
              <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-wider text-[#B19EEF]">
                Admin Studio
              </span>
            </div>
          )}
        </a>

        {onCloseMobile ? (
          <button
            type="button"
            aria-label="Tutup navigasi"
            onClick={onCloseMobile}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : onToggleCollapse ? (
          <button
            type="button"
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            onClick={onToggleCollapse}
            className="hidden size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition hover:bg-white/[0.06] hover:text-white lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        ) : null}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav
        aria-label="Navigasi CMS"
        className={`flex-1 px-2.5 py-3 ${
          collapsed ? "overflow-visible" : "overflow-y-auto"
        }`}
      >
        <div className={collapsed ? "space-y-3" : "space-y-5"}>
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-2 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = path === item.href;
                  const countVal = item.countKey ? counts[item.countKey] : 0;

                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        aria-label={collapsed ? item.label : undefined}
                        onClick={() => onCloseMobile?.()}
                        className={`group relative flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors ${
                          collapsed ? "justify-center px-0" : ""
                        } ${
                          active
                            ? "border border-[#B19EEF]/35 bg-[#1b1929] text-[#fafafa] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                            : "border border-transparent text-neutral-400 hover:bg-white/[0.04] hover:text-neutral-100"
                        }`}
                      >
                        {active && !collapsed && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#B19EEF]"
                          />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            active
                              ? "text-[#B19EEF]"
                              : "text-neutral-500 group-hover:text-neutral-200"
                          }`}
                        />
                        {collapsed ? (
                          <>
                            {countVal > 0 && (
                              <span
                                aria-hidden="true"
                                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-400"
                              />
                            )}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-full top-1/2 z-[70] ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/[0.12] bg-[#16161f] px-2.5 py-1 text-xs font-medium text-[#fafafa] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
                            >
                              {item.label}
                              {countVal > 0 ? ` (${countVal})` : ""}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="min-w-0 flex-1 truncate">
                              {item.label}
                            </span>
                            {countVal > 0 && (
                              <span
                                className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1.5 font-mono text-[11px] tabular-nums ${
                                  item.countKey === "pendingOrders"
                                    ? "border border-amber-400/35 bg-amber-400/15 text-amber-200"
                                    : "bg-white/[0.07] text-neutral-300"
                                }`}
                              >
                                {countVal}
                              </span>
                            )}
                          </>
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Secondary Links Footer */}
      <div className="border-t border-white/[0.08] p-2.5">
        <ul className="space-y-0.5">
          {SECONDARY_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  aria-label={collapsed ? link.label : undefined}
                  className={`group relative flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-neutral-400 transition-colors hover:bg-white/[0.04] hover:text-neutral-100 ${
                    collapsed ? "justify-center px-0" : ""
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-500 group-hover:text-neutral-200" />
                  {collapsed ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-full top-1/2 z-[70] ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/[0.12] bg-[#16161f] px-2.5 py-1 text-xs font-medium text-[#fafafa] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
                    >
                      {link.label}
                    </span>
                  ) : (
                    <span className="truncate">{link.label}</span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

const AdminLayout = ({ children }) => {
  const [user, setUser] = useState(cachedAdminUser);
  const [checking, setChecking] = useState(!cachedAdminUser);
  const [counts, setCounts] = useState(cachedNavCounts);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [quickIndex, setQuickIndex] = useState(0);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [path, setPath] = useState(
    () => window.location.pathname.replace(/\/+$/, "") || "/",
  );

  const menuRef = useRef(null);
  const quickInputRef = useRef(null);

  const loadNavCounts = useCallback(async () => {
    const [{ count: pendingCount }, { count: bookingCount }, { data: userRows }] =
      await Promise.all([
        supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("class_bookings")
          .select("id", { count: "exact", head: true })
          .eq("status", "scheduled"),
        supabase.rpc("get_admin_users_overview"),
      ]);
    const memberCount = Array.isArray(userRows)
      ? userRows.filter((u) => !u.is_admin).length
      : 0;
    const next = {
      pendingOrders: pendingCount || 0,
      scheduledBookings: bookingCount || 0,
      totalMembers: memberCount,
      ts: Date.now(),
    };
    cachedNavCounts = next;
    setCounts(next);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setPath(window.location.pathname.replace(/\/+$/, "") || "/");
      setMenuOpen(false);
      setMobileOpen(false);
      setQuickOpen(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    let active = true;
    if (!cachedAdminUser) {
      (async () => {
        const { data } = await supabase.auth.getSession();
        const session = data.session;
        if (!session) {
          window.location.replace("/admin/login");
          return;
        }
        if (!(await isAdmin(session.user.id))) {
          window.location.replace("/account");
          return;
        }
        cachedAdminUser = session.user;
        if (active) {
          setUser(session.user);
          setChecking(false);
          loadNavCounts();
        }
      })();
    } else if (Date.now() - cachedNavCounts.ts > 15000) {
      loadNavCounts();
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        cachedAdminUser = null;
        window.location.replace("/admin/login");
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadNavCounts]);

  // Global keyboard shortcuts (Ctrl+K / Cmd+K / Escape)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickOpen((prev) => !prev);
        setQuickQuery("");
        setQuickIndex(0);
      } else if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
        setQuickOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (quickOpen) {
      requestAnimationFrame(() => quickInputRef.current?.focus());
    }
  }, [quickOpen]);

  // Close account dropdown on outside click
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [menuOpen]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const logout = async () => {
    cachedAdminUser = null;
    await supabase.auth.signOut();
    window.location.replace("/admin/login");
  };

  // Tangkap semua klik link internal /admin* agar pindah halaman instan tanpa reload browser
  const handleLinkCapture = (e) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    const anchor = e.target.closest('a[href^="/admin"]');
    if (!anchor || anchor.target) return;
    e.preventDefault();
    navigateTo(anchor.getAttribute("href"));
  };

  const activeNav = useMemo(
    () => ALL_NAV_ITEMS.find((i) => i.href === path) || ALL_NAV_ITEMS[0],
    [path],
  );

  const filteredQuickItems = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS;
    return ALL_NAV_ITEMS.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        i.href.toLowerCase().includes(q),
    );
  }, [quickQuery]);

  const onQuickKeyDown = (e) => {
    if (filteredQuickItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setQuickIndex((i) => (i + 1) % filteredQuickItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setQuickIndex(
        (i) => (i - 1 + filteredQuickItems.length) % filteredQuickItems.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = filteredQuickItems[quickIndex] || filteredQuickItems[0];
      if (picked) {
        setQuickOpen(false);
        navigateTo(picked.href);
      }
    }
  };

  const initial = (user?.email || "A")[0].toUpperCase();

  return (
    <div
      onClick={handleLinkCapture}
      className="rb-admin-shell font-jakarta flex min-h-screen w-full bg-[#09090d] text-[#fafafa]"
    >
      {/* Desktop Sidebar (React Bits Pro app-shell-3) */}
      <aside
        className={`hidden shrink-0 border-r border-white/[0.08] bg-[#0f0f15] transition-[width] duration-200 lg:block ${
          collapsed ? "w-[68px]" : "w-[244px]"
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            path={path}
            collapsed={collapsed}
            counts={counts}
            onToggleCollapse={toggleCollapse}
          />
        </div>
      </aside>

      {/* Mobile Slide-over Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-[264px] border-r border-white/[0.1] bg-[#0f0f15] shadow-2xl"
            >
              <SidebarContent
                path={path}
                collapsed={false}
                counts={counts}
                onCloseMobile={() => setMobileOpen(false)}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0d0d13]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] bg-[#16161d] text-neutral-300 transition hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <a
                href="/admin"
                className="hidden font-medium text-neutral-400 transition hover:text-white sm:inline"
              >
                Dziths CMS
              </a>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-neutral-600 sm:inline" />
              <span className="truncate font-medium text-[#fafafa]">
                {activeNav?.label || "Overview"}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Quick Jump Search Trigger */}
            <button
              type="button"
              onClick={() => {
                setQuickOpen(true);
                setQuickQuery("");
                setQuickIndex(0);
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-white/[0.1] bg-[#14141b] px-2.5 text-xs text-neutral-400 transition hover:border-white/25 hover:text-neutral-100"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cari modul…</span>
              <kbd className="hidden rounded border border-white/[0.12] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-neutral-300 md:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Pending Verification Quick Badge */}
            {counts.pendingOrders > 0 && (
              <a
                href="/admin/orders"
                className="hidden items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20 sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span>{counts.pendingOrders} menunggu</span>
              </a>
            )}

            {/* Account Dropdown */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((m) => !m)}
                className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-white/[0.1] bg-[#14141b] pl-1.5 pr-2.5 text-xs transition hover:border-white/25"
              >
                <span className="flex size-5 items-center justify-center rounded-md bg-[#B19EEF]/20 font-mono text-[11px] font-semibold text-[#e9e0ff]">
                  {initial}
                </span>
                <span className="hidden max-w-[140px] truncate font-medium text-neutral-200 sm:inline">
                  {user?.email || "Admin"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-40 mt-2 w-60 rounded-xl border border-white/[0.12] bg-[#14141c] p-1.5 text-sm shadow-[0_16px_40px_-12px_rgba(0,0,0,0.85)]"
                >
                  <div className="border-b border-white/[0.08] px-2.5 py-2">
                    <p className="text-xs font-semibold text-[#fafafa]">
                      Administrator
                    </p>
                    <p className="truncate font-mono text-[11px] text-neutral-400">
                      {user?.email || "admin"}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <a
                      href="/admin/settings"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-300 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <Settings className="h-3.5 w-3.5 text-neutral-400" />
                      <span>Pengaturan CMS</span>
                    </a>
                    <a
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-300 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-neutral-400" />
                      <span>Lihat Website</span>
                    </a>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-red-300 transition hover:bg-red-500/15"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {checking ? (
            <div className="space-y-4">
              <div className="h-8 w-56 animate-pulse rounded-lg bg-white/[0.06]" />
              <div className="h-4 w-80 animate-pulse rounded-lg bg-white/[0.04]" />
              <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#111116] p-5 space-y-3">
                <div className="h-10 w-full animate-pulse rounded-lg bg-white/[0.05]" />
                <div className="h-12 w-full animate-pulse rounded-lg bg-white/[0.05]" />
                <div className="h-12 w-full animate-pulse rounded-lg bg-white/[0.05]" />
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Quick Jump Command Palette (Ctrl + K) */}
      <AnimatePresence>
        {quickOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setQuickOpen(false)}
            className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 p-4 pt-20 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111116] shadow-2xl"
            >
              <div className="flex items-center gap-2 border-b border-white/[0.08] px-3.5 py-2.5">
                <Search className="h-4 w-4 text-neutral-500" />
                <input
                  ref={quickInputRef}
                  type="text"
                  value={quickQuery}
                  onChange={(e) => {
                    setQuickQuery(e.target.value);
                    setQuickIndex(0);
                  }}
                  onKeyDown={onQuickKeyDown}
                  placeholder="Lompat ke modul CMS…"
                  className="h-8 w-full bg-transparent text-sm text-[#fafafa] placeholder:text-neutral-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400 hover:text-white"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {filteredQuickItems.length === 0 ? (
                  <p className="px-3 py-6 text-center text-xs text-neutral-500">
                    Modul tidak ditemukan.
                  </p>
                ) : (
                  filteredQuickItems.map((item, idx) => {
                    const Icon = item.icon;
                    const highlighted = idx === quickIndex;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          setQuickOpen(false);
                          navigateTo(item.href);
                        }}
                        onMouseEnter={() => setQuickIndex(idx)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                          highlighted
                            ? "bg-[#1f1d2d] text-[#fafafa]"
                            : "text-neutral-300 hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#B19EEF]" />
                          <span className="font-medium">{item.label}</span>
                        </div>
                        <span className="font-mono text-[10px] text-neutral-500">
                          {item.group}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminLayout;
