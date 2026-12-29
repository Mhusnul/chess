import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import { supabase } from "../utils/supabase";
import { isAdmin } from "../utils/adminAuth";
import { useAuth } from "../hooks/useAuth";
import { useSiteSettings } from "../hooks/useSiteSettings";

const EASE = [0.22, 1, 0.36, 1];

const spaNavigate = (href) => {
  if (window.location.pathname + window.location.search !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

const safeRedirectTarget = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const target = params.get("redirect") || "/account";
    if (target.startsWith("/") && !target.startsWith("//")) return target;
  } catch {
    // ignore URL errors
  }
  return "/account";
};

const CHESSBOARD_CARD_BG = {
  backgroundImage:
    "conic-gradient(rgba(177, 158, 239, 0.14) 90deg, rgba(10, 10, 14, 0.25) 90deg 180deg, rgba(177, 158, 239, 0.14) 180deg 270deg, rgba(10, 10, 14, 0.25) 270deg)",
  backgroundSize: "34px 34px",
  maskImage:
    "linear-gradient(125deg, transparent 15%, rgba(0, 0, 0, 0.35) 55%, rgba(0, 0, 0, 0.9) 100%)",
  WebkitMaskImage:
    "linear-gradient(125deg, transparent 15%, rgba(0, 0, 0, 0.35) 55%, rgba(0, 0, 0, 0.9) 100%)",
};

export default function Auth({ initialMode = "login" }) {
  const reduce = useReducedMotion();
  const { user, isAdminUser, loading: authLoading } = useAuth();
  const settings = useSiteSettings();
  const redirectTo = useMemo(() => safeRedirectTarget(), []);

  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState("");
  const [unconfirmedEmail, setUnconfirmedEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState("");
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const adminWaNumber = useMemo(() => {
    const digits = String(settings.whatsapp_number || "").replace(/\D/g, "");
    if (!digits) return "6282340875540";
    return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  }, [settings.whatsapp_number]);

  const forgotWaHref = useMemo(() => {
    const targetEmail = email.trim() || "[email akun saya]";
    const text = `Halo Admin Dziths Chess, saya lupa password akun member dengan email ${targetEmail}. Mohon bantuannya untuk reset password agar saya bisa login & checkout. Terima kasih!`;
    return `https://wa.me/${adminWaNumber}?text=${encodeURIComponent(text)}`;
  }, [adminWaNumber, email]);

  const loginRedirectUrl = useMemo(() => {
    const suffix =
      redirectTo && redirectTo !== "/account"
        ? `?redirect=${encodeURIComponent(redirectTo)}`
        : "";
    return `${window.location.origin}/login${suffix}`;
  }, [redirectTo]);

  useEffect(() => {
    setMode(initialMode);
    setError("");
    setNotice("");
    setPendingVerificationEmail("");
    setUnconfirmedEmail("");
    setResendNotice("");
    setShowForgotHelp(false);
  }, [initialMode]);

  useEffect(() => {
    if (!authLoading && user) {
      if (isAdminUser && redirectTo !== "/checkout") {
        window.location.replace("/admin");
        return;
      }
      spaNavigate(redirectTo);
    }
  }, [authLoading, user, isAdminUser, redirectTo]);

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPendingVerificationEmail("");
    setUnconfirmedEmail("");
    setResendNotice("");
    setShowForgotHelp(false);
    const suffix =
      redirectTo && redirectTo !== "/account"
        ? `?redirect=${encodeURIComponent(redirectTo)}`
        : "";
    const target = `${nextMode === "register" ? "/register" : "/login"}${suffix}`;
    window.history.replaceState({}, "", target);
  };

  const handleResendVerification = async (targetEmail) => {
    const cleanTarget = (targetEmail || email).trim().toLowerCase();
    if (!cleanTarget || resending) return;
    setResending(true);
    setResendNotice("");
    setError("");
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email: cleanTarget,
      options: { emailRedirectTo: loginRedirectUrl },
    });
    setResending(false);
    if (resendErr) {
      setError(resendErr.message || "Gagal mengirim ulang email verifikasi.");
      return;
    }
    setResendNotice(`Email verifikasi baru sudah dikirim ke ${cleanTarget}.`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setUnconfirmedEmail("");
    setResendNotice("");
    setSubmitting(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (mode === "register") {
        if (!fullName.trim()) throw new Error("Nama lengkap wajib diisi.");
        if (phone.trim().length < 5) {
          throw new Error("Nomor WhatsApp minimal 5 digit.");
        }
        if (password.length < 6) {
          throw new Error("Password minimal 6 karakter.");
        }

        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: loginRedirectUrl,
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (signUpErr) throw signUpErr;

        if (data?.user && data?.session) {
          await supabase.from("profiles").upsert(
            {
              user_id: data.user.id,
              full_name: fullName.trim(),
              email: cleanEmail,
              phone: phone.trim(),
            },
            { onConflict: "user_id" },
          );
          spaNavigate(redirectTo);
          return;
        }

        setPendingVerificationEmail(cleanEmail);
        setPassword("");
      } else {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
        if (signInErr) throw signInErr;

        if (data?.user) {
          if (redirectTo !== "/checkout" && (await isAdmin(data.user.id))) {
            window.location.replace("/admin");
            return;
          }
          spaNavigate(redirectTo);
        }
      }
    } catch (err) {
      const msg = err?.message || "Terjadi kesalahan. Silakan coba lagi.";
      const lower = msg.toLowerCase();
      if (lower.includes("email not confirmed")) {
        setUnconfirmedEmail(cleanEmail);
        setError(
          "Email kamu belum diverifikasi. Silakan buka email (termasuk folder Spam) dan klik tautan konfirmasi terlebih dahulu sebelum login.",
        );
      } else if (lower.includes("invalid login credentials")) {
        setError("Email atau password salah.");
      } else if (lower.includes("already registered")) {
        setError("Email sudah terdaftar. Silakan masuk dengan akun tersebut.");
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "h-12 w-full rounded-2xl border border-white/10 bg-black/40 pl-11 pr-4 text-sm text-[#fafafa] placeholder:text-neutral-500 transition focus:border-[#B19EEF] focus:outline-none";

  return (
    <div className="font-jakarta flex min-h-screen w-full flex-col bg-[#0a0a0a] text-[#fafafa] [overflow-x:clip]">
      <ModernNav />

      <main className="relative flex flex-1 items-center px-4 pt-28 pb-20 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(177,158,239,0.14)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1120px] grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_minmax(0,460px)] lg:gap-16">
          {/* Left Editorial Showcase */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="hidden lg:block"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]" />
              <span>Portal Murid & Pembeli Dziths Chess</span>
            </div>

            <h1 className="mt-5 font-instrument-serif text-5xl leading-[1.02] tracking-[-0.025em] text-[#fafafa] xl:text-6xl">
              {mode === "register"
                ? "Mulai perjalanan caturnya dengan akunmu."
                : "Selamat datang kembali di papan."}
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#a3a3a3]">
              Satu akun untuk checkout buku & kelas, memantau status verifikasi
              pembayaran dari admin CMS, memilih jadwal sesi kosong pelatih, dan
              menyinkronkan jadwal ke Google Calendar.
            </p>

            <div className="mt-8 flex items-center gap-6">
              <div className="h-[220px] w-[220px] shrink-0">
                <ChessPiece3D
                  piece={mode === "register" ? "queen" : "king"}
                  speed={0.42}
                  cursorInteraction={true}
                  dragToSpin={true}
                  className="h-full w-full"
                />
              </div>
              <ul className="space-y-3 text-sm text-neutral-300">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B19EEF]" />
                  <span>Riwayat pesanan & status verifikasi real-time</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B19EEF]" />
                  <span>Kalender ketersediaan Coach CM Dziths langsung</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B19EEF]" />
                  <span>Sinkronisasi sesi 1-klik ke Google Calendar</span>
                </li>
              </ul>
            </div>
          </motion.div>

          {/* Right Auth Card */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.06 }}
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#16161c] via-[#111116] to-[#0c0c10] p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)] sm:p-8"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-65"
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

            <div className="relative z-10">
              <div className="mb-6 flex rounded-full border border-white/10 bg-black/50 p-1">
                <button
                  type="button"
                  onClick={() => handleModeSwitch("login")}
                  className={`flex-1 cursor-pointer rounded-full py-2.5 text-sm font-medium transition ${
                    mode === "login"
                      ? "bg-[#fafafa] text-[#0a0a0a]"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  Masuk Member
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch("register")}
                  className={`flex-1 cursor-pointer rounded-full py-2.5 text-sm font-medium transition ${
                    mode === "register"
                      ? "bg-[#fafafa] text-[#0a0a0a]"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  Daftar Member
                </button>
              </div>

              {pendingVerificationEmail ? (
                <div className="py-2">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#B19EEF]/40 bg-[#B19EEF]/15">
                    <MailCheck className="h-7 w-7 text-[#B19EEF]" />
                  </div>
                  <h2 className="font-instrument-serif text-3xl text-[#fafafa]">
                    Konfirmasi Email Dulu Sebelum Login
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#a3a3a3]">
                    Kami sudah mengirim tautan verifikasi ke{" "}
                    <strong className="text-[#fafafa]">
                      {pendingVerificationEmail}
                    </strong>
                    . Akun baru harus dikonfirmasi lewat email terlebih dahulu
                    sebelum bisa masuk.
                  </p>

                  <ol className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed text-neutral-300">
                    <li>
                      1. Buka kotak masuk email kamu (cek juga folder{" "}
                      <strong className="text-white">Spam / Promosi</strong>).
                    </li>
                    <li>
                      2. Klik tombol / link konfirmasi dari Dziths Chess /
                      Supabase Auth.
                    </li>
                    <li>
                      3. Setelah terkonfirmasi, kembali ke halaman{" "}
                      <strong className="text-white">Masuk</strong> untuk login.
                    </li>
                  </ol>

                  {error && (
                    <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-200">
                      {error}
                    </div>
                  )}

                  {resendNotice && (
                    <div className="mt-4 flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{resendNotice}</span>
                    </div>
                  )}

                  <div className="mt-6 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const confirmedTarget = pendingVerificationEmail;
                        handleModeSwitch("login");
                        setEmail(confirmedTarget);
                      }}
                      className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-5 text-sm font-semibold text-[#0a0a0a] transition hover:bg-neutral-200"
                    >
                      <span>Sudah Konfirmasi? Masuk Sekarang</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={resending}
                      onClick={() =>
                        handleResendVerification(pendingVerificationEmail)
                      }
                      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 text-xs font-medium text-neutral-200 transition hover:bg-white/10 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
                      />
                      <span>
                        {resending
                          ? "Mengirim ulang..."
                          : "Kirim Ulang Email Verifikasi"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="font-instrument-serif text-3xl text-[#fafafa]">
                    {mode === "register" ? "Buat Akun Member" : "Masuk Akun Member"}
                  </h2>
                  <p className="mt-1 text-sm text-[#a3a3a3]">
                    {mode === "register"
                      ? "Lengkapi data singkat untuk checkout dan booking jadwal kelas."
                      : "Gunakan email & password yang sudah terdaftar."}
                  </p>

                  {error && (
                    <div className="mt-4 space-y-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-200">
                      <p>{error}</p>
                      {unconfirmedEmail && (
                        <button
                          type="button"
                          disabled={resending}
                          onClick={() =>
                            handleResendVerification(unconfirmedEmail)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-300/35 bg-red-400/15 px-3 py-1 text-[11px] font-semibold text-red-100 hover:bg-red-400/25 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${resending ? "animate-spin" : ""}`}
                          />
                          <span>Kirim Ulang Email Verifikasi</span>
                        </button>
                      )}
                    </div>
                  )}

                  {(notice || resendNotice) && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{resendNotice || notice}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === "register" && (
                  <>
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="mb-1.5 block text-xs font-medium text-neutral-300"
                      >
                        Nama Lengkap
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Nama lengkap kamu"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="mb-1.5 block text-xs font-medium text-neutral-300"
                      >
                        Nomor WhatsApp
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                        <input
                          id="auth-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-medium text-neutral-300"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-neutral-300"
                    >
                      Password
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => setShowForgotHelp((v) => !v)}
                        className="cursor-pointer text-xs font-medium text-[#d8ccff] transition hover:text-white"
                      >
                        Lupa password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className={`${inputCls} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword
                          ? "Sembunyikan password"
                          : "Lihat password"
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === "login" && showForgotHelp && (
                  <div className="space-y-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-100">
                    <p>
                      Data belanja, kelas, e-book, dan jurnal kamu tetap aman.
                      Hubungi Admin via WhatsApp untuk reset password langsung.
                    </p>
                    <a
                      href={forgotWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-3 text-xs font-semibold text-emerald-50 transition hover:bg-emerald-400/25"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Reset Password via WhatsApp Admin</span>
                    </a>
                  </div>
                )}

                {mode === "register" && (
                  <p className="rounded-2xl border border-[#B19EEF]/25 bg-[#B19EEF]/10 px-3.5 py-2.5 text-xs leading-relaxed text-neutral-200">
                    Akun langsung aktif setelah mendaftar—kamu bisa langsung
                    lanjut checkout, akses e-book, dan booking jadwal kelas.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-5 text-sm font-semibold text-[#0a0a0a] shadow-[0_0_24px_rgba(177,158,239,0.22)] transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {mode === "register"
                          ? "Daftar & Masuk Sekarang"
                          : "Masuk Sekarang"}
                      </span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
      <Cart />
    </div>
  );
}
