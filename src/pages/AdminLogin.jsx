import { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Shield,
} from "lucide-react";
import Squares from "../components/reactbits/Squares";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import ChessPiece3D from "../components/reactbits/ChessPiece3D";
import BlurText from "../components/reactbits/BlurText";
import ShinyText from "../components/reactbits/ShinyText";
import AnimatedContent from "../components/reactbits/AnimatedContent";
import { supabase } from "../utils/supabase";
import { isAdmin } from "../utils/adminAuth";

// React Bits Pro authentication-1 dark-mode input & button styles
const inputBoxCls =
  "relative flex h-10 w-full min-w-0 items-center rounded-lg border border-white/[0.12] bg-[#14141c] text-sm text-[#fafafa] shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] transition-[border-color,box-shadow] duration-150 hover:border-white/25 focus-within:border-[#B19EEF] focus-within:ring-2 focus-within:ring-[#B19EEF]/20";
const inputControlCls =
  "h-full w-full min-w-0 flex-1 bg-transparent px-3 text-sm text-[#fafafa] placeholder:text-neutral-500 outline-none";
const primaryBtnCls =
  "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-4 text-sm font-semibold text-[#0a0a0a] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_1px_2px_rgba(0,0,0,0.45)] transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

const AdminLogin = () => {
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [caps, setCaps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [memberEmail, setMemberEmail] = useState("");
  const [error, setError] = useState("");

  // Jika sudah login sebagai admin, langsung ke dashboard; jika sesi member, beri info
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        if (await isAdmin(data.session.user.id)) {
          window.location.replace("/admin");
          return;
        }
        setMemberEmail(data.session.user.email || "Member");
      }
      setChecking(false);
    })();
  }, []);

  const trackCaps = (e) => {
    setCaps(e.getModifierState?.("CapsLock") ?? false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError("Email atau password salah.");
      setLoading(false);
      return;
    }

    if (!(await isAdmin(data.user.id))) {
      await supabase.auth.signOut();
      setMemberEmail("");
      setError(
        "Akun Member tidak memiliki akses ke Admin CMS. Gunakan halaman Login Member.",
      );
      setLoading(false);
      return;
    }

    window.location.replace("/admin");
  };

  if (checking) {
    return (
      <div className="font-jakarta flex min-h-screen items-center justify-center bg-[#060010]">
        <Loader2 className="h-8 w-8 animate-spin text-[#B19EEF]" />
      </div>
    );
  }

  return (
    <div className="font-jakarta relative flex min-h-screen w-full flex-col overflow-hidden bg-[#060010] px-4 py-10 text-[#fafafa]">
      {/* React Bits Interactive Squares Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Squares
          direction="diagonal"
          speed={0.3}
          borderColor="rgba(177, 158, 239, 0.09)"
          hoverFillColor="rgba(177, 158, 239, 0.14)"
          squareSize={52}
        />
      </div>

      {/* Ambient Violet Spotlight Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(177, 158, 239, 0.32) 0%, rgba(82, 39, 255, 0.14) 45%, transparent 72%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center">
        <AnimatedContent distance={20} duration={0.45}>
          <SpotlightCard
            spotlightColor="rgba(177, 158, 239, 0.16)"
            className="rounded-2xl border-white/[0.1] bg-[#101016]/95 p-6 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, #B19EEF 50%, transparent 100%)",
              }}
            />

            <div className="relative z-10">
              {/* Header */}
              <div className="flex flex-col items-center text-center">
                <div className="mx-auto h-16 w-16">
                  <ChessPiece3D
                    piece="king"
                    speed={0.45}
                    cursorInteraction={true}
                    dragToSpin={false}
                    className="h-full w-full"
                  />
                </div>

                <div className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/10 px-3 py-1">
                  <Shield className="h-3.5 w-3.5 text-[#B19EEF]" />
                  <ShinyText
                    text="Khusus Admin CMS"
                    speed={4}
                    className="text-[11px] font-medium text-[#d8ccff]"
                  />
                </div>

                <BlurText
                  as="h1"
                  text="Portal Admin"
                  delay={50}
                  className="mt-3 justify-center font-instrument-serif text-3xl text-[#fafafa]"
                />
                <p className="mt-1.5 max-w-[34ch] text-xs leading-relaxed text-neutral-400">
                  Masuk dengan akun administrator untuk mengelola kelas, buku,
                  jadwal &amp; pesanan.
                </p>
              </div>

              {/* Active Member Session Notice */}
              {memberEmail && (
                <div className="mt-5 space-y-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-xs text-amber-100">
                  <p className="leading-relaxed">
                    Saat ini kamu sedang login sebagai <strong>Member</strong>{" "}
                    ({memberEmail}). Akun Member tidak bisa membuka Admin CMS.
                  </p>
                  <a
                    href="/account"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#B19EEF] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke Akun Member
                  </a>
                </div>
              )}

              {/* Login Form */}
              <form
                onSubmit={handleSubmit}
                aria-describedby={error ? errorId : undefined}
                className="mt-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor={emailId}
                    className="block text-xs font-medium text-neutral-300"
                  >
                    Email Admin
                  </label>
                  <div className={inputBoxCls}>
                    <span className="flex shrink-0 items-center pl-3 text-neutral-500">
                      <Mail className="h-4 w-4" />
                    </span>
                    <input
                      id={emailId}
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="admin@dzithschess.com"
                      aria-invalid={Boolean(error)}
                      className={`${inputControlCls} pl-2.5`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={passwordId}
                    className="block text-xs font-medium text-neutral-300"
                  >
                    Password
                  </label>
                  <div className={inputBoxCls}>
                    <span className="flex shrink-0 items-center pl-3 text-neutral-500">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      id={passwordId}
                      type={reveal ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError("");
                      }}
                      onKeyUp={trackCaps}
                      onKeyDown={trackCaps}
                      onBlur={() => setCaps(false)}
                      placeholder="Masukkan password admin"
                      aria-invalid={Boolean(error)}
                      className={`${inputControlCls} pl-2.5 pr-1`}
                    />
                    <span className="flex shrink-0 items-center pr-1.5">
                      <button
                        type="button"
                        onClick={() => setReveal((v) => !v)}
                        aria-label={
                          reveal
                            ? "Sembunyikan password"
                            : "Tampilkan password"
                        }
                        className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition hover:bg-white/[0.06] hover:text-[#fafafa]"
                      >
                        {reveal ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </span>
                  </div>
                  {caps && (
                    <p className="text-[11px] text-amber-300">
                      Caps Lock sedang aktif.
                    </p>
                  )}
                </div>

                {error && (
                  <div
                    id={errorId}
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className={primaryBtnCls}
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{loading ? "Memverifikasi..." : "Masuk Admin CMS"}</span>
                  </button>
                </div>
              </form>

              <div className="mt-6 border-t border-white/[0.07] pt-4 text-center text-xs text-neutral-400">
                Bukan admin?{" "}
                <a
                  href="/login"
                  className="font-medium text-[#fafafa] underline decoration-white/30 underline-offset-4 transition hover:text-[#B19EEF] hover:decoration-[#B19EEF]"
                >
                  Masuk sebagai Member
                </a>
              </div>
            </div>
          </SpotlightCard>
        </AnimatedContent>

        {/* Footer links below card */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-neutral-500">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 transition hover:text-neutral-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Website</span>
          </a>
          <span className="font-mono text-[11px] text-neutral-600">
            Dziths Chess CMS · Akses Terbatas
          </span>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
