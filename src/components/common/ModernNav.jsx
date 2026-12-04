import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  Shield,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import useCartStore from "../../store/cartStore";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { useAuth } from "../../hooks/useAuth";
import logo from "../../assets/logo1.png";

const EASE = [0.22, 1, 0.36, 1];

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "/", match: ["/"] },
  { id: "class", label: "Kelas", href: "/class", match: ["/class", "/kelas"] },
  { id: "book", label: "Book", href: "/book", match: ["/book", "/books"] },
  { id: "blog", label: "Blog", href: "/blog", match: ["/blog"], prefix: true },
  {
    id: "community",
    label: "Komunitas",
    href: "/community",
    match: ["/community", "/komunitas"],
  },
  {
    id: "contact",
    label: "Kontak",
    href: "/contact",
    match: ["/contact", "/kontak"],
  },
];

const normalizePath = (pathname) => pathname.replace(/\/+$/, "") || "/";

const getActiveIndex = (path) =>
  NAV_ITEMS.findIndex((item) => {
    if (item.prefix && path.startsWith(`${item.href}/`)) return true;
    return item.match.includes(path);
  });

const navigateTo = (href) => {
  if (!href) return;
  const targetPath = normalizePath(href);
  const currentPath = normalizePath(window.location.pathname);

  if (currentPath !== targetPath) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]";

const ModernNav = () => {
  const settings = useSiteSettings();
  const reduce = useReducedMotion();
  const [condensed, setCondensed] = useState(false);
  const [activePath, setActivePath] = useState(() =>
    normalizePath(window.location.pathname),
  );
  const [open, setOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const frame = useRef(0);
  const headerRef = useRef(null);
  const donateTimerRef = useRef(null);

  const { user, profile, isAdminUser } = useAuth();
  const { items } = useCartStore();
  const totalItems = items.reduce((sum, it) => sum + (it.quantity || 0), 0);
  const firstName = (
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Akun"
  ).split(" ")[0];

  const active = getActiveIndex(activePath);
  const mobileLabel =
    active >= 0
      ? NAV_ITEMS[active].label
      : activePath === "/checkout"
        ? "Keranjang"
        : activePath === "/account" || activePath === "/profile"
          ? "Akun Saya"
          : activePath === "/login"
            ? "Masuk"
            : activePath === "/register"
              ? "Daftar"
              : "Dziths Chess";

  useEffect(() => {
    const onPop = () => setActivePath(normalizePath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const doc = headerRef.current?.ownerDocument ?? document;
    const win = doc.defaultView ?? window;

    const update = () => {
      frame.current = 0;
      setCondensed(win.scrollY > 24);
    };

    const onScroll = () => {
      if (!frame.current) frame.current = win.requestAnimationFrame(update);
    };

    update();
    win.addEventListener("scroll", onScroll, { passive: true });
    win.addEventListener("resize", onScroll);
    return () => {
      win.removeEventListener("scroll", onScroll);
      win.removeEventListener("resize", onScroll);
      if (frame.current) win.cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setDonateOpen(false);
      }
    };
    const onPointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setOpen(false);
        setDonateOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const handleLinkClick = (event, href) => {
    event.preventDefault();
    setOpen(false);
    setDonateOpen(false);
    navigateTo(href);
  };

  const layoutTransition = { duration: reduce ? 0 : 0.45, ease: EASE };
  const pillTransition = reduce
    ? { duration: 0 }
    : { type: "spring", bounce: 0, duration: 0.4 };

  return (
    <div
      ref={headerRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6 lg:px-8 font-jakarta"
    >
      <LayoutGroup>
        <div className="mx-auto flex w-full max-w-[1400px] justify-center">
          <motion.nav
            layout
            aria-label="Primary"
            initial={{ opacity: 0, y: reduce ? 0 : -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              layout: layoutTransition,
              duration: 0.6,
              ease: EASE,
            }}
            style={{ borderRadius: 9999 }}
            className={`pointer-events-auto relative flex items-center ${
              condensed
                ? "h-14 w-full gap-2 bg-[#141414]/90 backdrop-blur-xl pl-[14px] pr-1.5 shadow-[0_12px_36px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/10 lg:w-auto lg:gap-5"
                : "h-16 w-full justify-between gap-6 bg-transparent"
            }`}
          >
            <motion.a
              layout="position"
              transition={layoutTransition}
              href="/"
              onClick={(e) => handleLinkClick(e, "/")}
              className={`flex shrink-0 items-center gap-2.5 rounded-full text-white ${focusRing}`}
            >
              <img
                src={logo}
                alt="Dziths Chess"
                className="h-7 w-7 rounded-full object-contain"
              />
              <span className="text-[15px] font-medium tracking-tight text-white">
                Dziths Chess
              </span>
            </motion.a>

            <motion.ul
              layout="position"
              transition={layoutTransition}
              className={`hidden items-center lg:flex ${
                condensed ? "" : "absolute left-1/2 -translate-x-1/2"
              }`}
            >
              {NAV_ITEMS.map((item, index) => {
                const isActive = active === index;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex h-10 items-center rounded-full px-3.5 text-sm font-medium transition-colors duration-200 whitespace-nowrap ${focusRing} ${
                        isActive
                          ? "text-white"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="navigation17-indicator"
                          transition={pillTransition}
                          style={{ borderRadius: 9999 }}
                          className="absolute inset-0 bg-neutral-800"
                        />
                      )}
                      <span className="relative">{item.label}</span>
                    </a>
                  </li>
                );
              })}

              <li
                className="relative"
                onMouseEnter={() => {
                  if (donateTimerRef.current) {
                    clearTimeout(donateTimerRef.current);
                  }
                  setDonateOpen(true);
                }}
                onMouseLeave={() => {
                  donateTimerRef.current = setTimeout(
                    () => setDonateOpen(false),
                    160,
                  );
                }}
              >
                <button
                  type="button"
                  onClick={() => setDonateOpen((v) => !v)}
                  aria-expanded={donateOpen}
                  aria-haspopup="true"
                  className={`relative flex h-10 cursor-pointer items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-colors duration-200 whitespace-nowrap ${focusRing} ${
                    donateOpen
                      ? "text-white"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <span>Donasi</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      donateOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden
                  />
                </button>

                <AnimatePresence>
                  {donateOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: reduce ? 0 : 8 }}
                      transition={{ duration: 0.18, ease: EASE }}
                      className="absolute right-0 top-full pt-2 z-50"
                    >
                      <div className="w-44 rounded-2xl border border-neutral-800 bg-[#141414]/95 backdrop-blur-xl p-1.5 shadow-2xl">
                        <a
                          href={settings.saweria_url || "https://saweria.co"}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setDonateOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                          <span>Saweria</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-neutral-500" />
                        </a>
                        <a
                          href={settings.sociabuzz_url || "https://sociabuzz.com"}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setDonateOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                          <span>Sociabuzz</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-neutral-500" />
                        </a>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            </motion.ul>

            <motion.span
              layout="position"
              transition={layoutTransition}
              className={`min-w-0 flex-1 truncate text-center text-sm font-medium text-white lg:hidden ${
                condensed ? "" : "invisible"
              }`}
              aria-hidden="true"
            >
              {mobileLabel}
            </motion.span>

            <motion.div
              layout="position"
              transition={layoutTransition}
              className="flex shrink-0 items-center gap-1.5"
            >
              {(!condensed || totalItems > 0) && (
                <a
                  href="/checkout"
                  onClick={(e) => handleLinkClick(e, "/checkout")}
                  aria-label="Keranjang & Checkout"
                  className={`hidden h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-neutral-300 transition-colors duration-200 hover:text-white lg:inline-flex whitespace-nowrap ${focusRing}`}
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden />
                  <span>Cart</span>
                  {totalItems > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#fafafa] px-1.5 text-[11px] font-bold text-[#0a0a0a]">
                      {totalItems}
                    </span>
                  )}
                </a>
              )}

              <a
                href={
                  user ? (isAdminUser ? "/admin" : "/account") : "/login"
                }
                onClick={(e) => {
                  if (user && isAdminUser) {
                    e.preventDefault();
                    setOpen(false);
                    window.location.href = "/admin";
                    return;
                  }
                  handleLinkClick(e, user ? "/account" : "/login");
                }}
                className={`hidden h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors duration-200 lg:inline-flex whitespace-nowrap ${focusRing} ${
                  user
                    ? isAdminUser
                      ? "border border-amber-400/45 bg-amber-400/15 text-amber-100 hover:border-amber-300 hover:bg-amber-400/25"
                      : activePath === "/account" || activePath === "/profile"
                        ? "border border-[#B19EEF]/50 bg-[#B19EEF]/20 text-white"
                        : "border border-white/10 bg-[#1a1a1f] text-white hover:border-[#B19EEF]/40 hover:bg-neutral-800"
                    : "bg-[#fafafa] text-[#0a0a0a] hover:bg-neutral-200"
                }`}
              >
                {user && isAdminUser ? (
                  <Shield className="h-4 w-4 shrink-0 text-amber-300" aria-hidden />
                ) : (
                  <User
                    className={`h-4 w-4 shrink-0 ${user ? "text-[#B19EEF]" : "text-[#0a0a0a]"}`}
                    aria-hidden
                  />
                )}
                <span className="max-w-[150px] truncate">
                  {user ? (isAdminUser ? "Admin CMS" : firstName) : "Masuk"}
                </span>
              </a>

              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                aria-controls="navigation17-menu"
                aria-label={open ? "Tutup menu" : "Buka menu"}
                className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white transition-colors duration-200 hover:bg-neutral-800 lg:hidden ${focusRing}`}
              >
                {open ? (
                  <X className="h-5 w-5" strokeWidth={1.75} />
                ) : (
                  <Menu className="h-5 w-5" strokeWidth={1.75} />
                )}
              </button>
            </motion.div>
          </motion.nav>
        </div>
      </LayoutGroup>

      <AnimatePresence>
        {open && (
          <motion.div
            id="navigation17-menu"
            initial={{ opacity: 0, y: reduce ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: reduce ? 0 : -6,
              transition: { duration: 0.15 },
            }}
            transition={{ duration: 0.3, ease: EASE }}
            className="pointer-events-auto mx-auto mt-2 w-full max-w-[1400px] rounded-[30px] border border-neutral-800 bg-[#141414]/95 backdrop-blur-xl p-2 shadow-2xl ring-1 ring-white/10 lg:hidden"
          >
            <ul>
              {NAV_ITEMS.map((item, index) => {
                const isActive = active === index;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex h-12 items-center justify-between rounded-[22px] px-4 text-[15px] font-medium transition-colors duration-200 ${focusRing} ${
                        isActive
                          ? "bg-neutral-800 text-white"
                          : "text-neutral-400 hover:bg-neutral-800/60 hover:text-white"
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="text-sm font-normal text-neutral-400">
                          Halaman aktif
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-2 px-2 pt-2">
              <a
                href={settings.saweria_url || "https://saweria.co"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-800/70 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white ${focusRing}`}
              >
                <span>Saweria</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400" />
              </a>
              <a
                href={settings.sociabuzz_url || "https://sociabuzz.com"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-800/70 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white ${focusRing}`}
              >
                <span>Sociabuzz</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400" />
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <a
                href="/checkout"
                onClick={(e) => handleLinkClick(e, "/checkout")}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-full border border-neutral-800 text-sm font-medium text-white transition-colors hover:bg-neutral-800/60 ${focusRing}`}
              >
                <ShoppingCart className="h-4 w-4" aria-hidden />
                <span>Cart{totalItems > 0 ? ` (${totalItems})` : ""}</span>
              </a>
              <a
                href={user ? (isAdminUser ? "/admin" : "/account") : "/login"}
                onClick={(e) => {
                  if (user && isAdminUser) {
                    e.preventDefault();
                    setOpen(false);
                    window.location.href = "/admin";
                    return;
                  }
                  handleLinkClick(e, user ? "/account" : "/login");
                }}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${focusRing} ${
                  user
                    ? isAdminUser
                      ? "border border-amber-400/45 bg-amber-400/15 text-amber-100 hover:bg-amber-400/25"
                      : "border border-[#B19EEF]/40 bg-[#B19EEF]/15 text-white hover:bg-[#B19EEF]/25"
                    : "bg-[#fafafa] text-[#0a0a0a] hover:bg-neutral-200"
                }`}
              >
                {user && isAdminUser ? (
                  <Shield className="h-4 w-4 shrink-0 text-amber-300" aria-hidden />
                ) : (
                  <User
                    className={`h-4 w-4 shrink-0 ${user ? "text-[#B19EEF]" : "text-[#0a0a0a]"}`}
                    aria-hidden
                  />
                )}
                <span className="truncate">
                  {user ? (isAdminUser ? "Admin CMS" : firstName) : "Masuk"}
                </span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ModernNav;
