import { useEffect, useState } from "react";
import { LogOut, Crown, ChevronDown } from "lucide-react";
import { supabase } from "../../utils/supabase";
import { isAdmin } from "../../utils/adminAuth";
import { Skeleton } from "./FormKit";

const NAV = [
  { label: "Overview", href: "/admin" },
  { label: "Pesanan", href: "/admin/orders" },
  { label: "Kelas", href: "/admin/courses" },
  { label: "Buku", href: "/admin/books" },
  { label: "Blog", href: "/admin/blogs" },
  { label: "Prestasi", href: "/admin/achievements" },
  { label: "Komunitas", href: "/admin/communities" },
  { label: "Pengaturan", href: "/admin/settings" },
];

// Cache sesi admin di memori agar pindah menu tidak re-check atau berkedip
let cachedAdminUser = null;

export const navigateTo = (href) => {
  if (window.location.pathname === href) return;
  window.history.pushState({}, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

const AdminLayout = ({ children }) => {
  const [user, setUser] = useState(cachedAdminUser);
  const [checking, setChecking] = useState(!cachedAdminUser);
  const [menu, setMenu] = useState(false);
  const [path, setPath] = useState(
    () => window.location.pathname.replace(/\/+$/, "") || "/",
  );

  useEffect(() => {
    const onPop = () => {
      setPath(window.location.pathname.replace(/\/+$/, "") || "/");
      setMenu(false);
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
        if (!session || !(await isAdmin(session.user.id))) {
          if (session) await supabase.auth.signOut();
          window.location.replace("/admin/login");
          return;
        }
        cachedAdminUser = session.user;
        if (active) {
          setUser(session.user);
          setChecking(false);
        }
      })();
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
  }, []);

  const logout = async () => {
    cachedAdminUser = null;
    await supabase.auth.signOut();
    window.location.replace("/admin/login");
  };

  // Tangkap semua klik link internal /admin* agar pindah halaman instan tanpa reload browser
  const handleLinkCapture = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const anchor = e.target.closest('a[href^="/admin"]');
    if (!anchor || anchor.target) return;
    e.preventDefault();
    navigateTo(anchor.getAttribute("href"));
  };

  const initial = (user?.email || "A")[0].toUpperCase();

  return (
    <div
      onClick={handleLinkCapture}
      className="min-h-screen bg-neutral-200 p-3 sm:p-6 font-sans text-neutral-900"
    >
      <div className="max-w-7xl mx-auto bg-neutral-100 rounded-[2rem] p-4 sm:p-6 min-h-[calc(100vh-3rem)]">
        {/* Top bar selalu tampil dan tidak hilang saat pindah modul */}
        <header className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="flex flex-wrap items-center gap-2 sm:gap-6 bg-white rounded-full pl-4 pr-2 py-2 shadow-sm">
            <div className="flex items-center gap-2 font-bold">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF8A4C] to-[#F4561F] flex items-center justify-center">
                <Crown className="w-4 h-4 text-white" />
              </span>
              Dziths
            </div>
            <nav className="flex flex-wrap gap-1">
              {NAV.map(({ label, href }) => (
                <a
                  key={href}
                  href={href}
                  className={`text-sm rounded-full px-4 py-2 transition ${
                    path === href
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-600 hover:bg-neutral-100"
                  }`}
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>

          <div className="relative">
            <button
              onClick={() => setMenu((m) => !m)}
              className="flex items-center gap-3 bg-white rounded-full pl-2 pr-4 py-2 shadow-sm"
            >
              <span className="w-8 h-8 rounded-full bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center">
                {initial}
              </span>
              <span className="text-left hidden sm:block leading-tight">
                <span className="block text-xs font-semibold">Admin</span>
                {user ? (
                  <span className="block text-[11px] text-neutral-500">{user.email}</span>
                ) : (
                  <Skeleton className="w-28 h-3 mt-1" />
                )}
              </span>
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            </button>
            {menu && (
              <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl shadow-lg p-1 z-20">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 text-sm text-left rounded-xl px-3 py-2 hover:bg-neutral-100"
                >
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              </div>
            )}
          </div>
        </header>

        <main>
          {checking ? (
            <div className="space-y-4">
              <Skeleton className="w-56 h-9" />
              <Skeleton className="w-80 h-4" />
              <div className="bg-white rounded-3xl p-6 shadow-sm space-y-3 mt-6">
                <Skeleton className="w-full h-10" />
                <Skeleton className="w-full h-12" />
                <Skeleton className="w-full h-12" />
                <Skeleton className="w-full h-12" />
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
