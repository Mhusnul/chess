import { useEffect, useState } from "react";
import { Lock, Mail, Loader2, Crown } from "lucide-react";
import { supabase } from "../utils/supabase";
import { isAdmin } from "../utils/adminAuth";

const inputCls =
  "w-full bg-neutral-50 border border-neutral-200 rounded-xl pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#F4622A]";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  // Jika sudah login sebagai admin, langsung ke dashboard
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session && (await isAdmin(data.session.user.id))) {
        window.location.replace("/admin");
        return;
      }
      setChecking(false);
    })();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError("Email atau password salah.");
      setLoading(false);
      return;
    }

    if (!(await isAdmin(data.user.id))) {
      await supabase.auth.signOut();
      setError("Akun ini tidak memiliki akses admin.");
      setLoading(false);
      return;
    }

    window.location.replace("/admin");
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-neutral-200 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#F4622A] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-200 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-4xl bg-neutral-100 rounded-[2rem] p-3 grid md:grid-cols-2 gap-3">
        {/* Brand panel */}
        <div
          className="hidden md:flex flex-col justify-between rounded-3xl p-8 text-white bg-gradient-to-br from-[#FF8A4C] to-[#F4561F]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(135deg, rgba(255,255,255,.18) 0 2px, transparent 2px 7px), linear-gradient(135deg,#FF8A4C,#F4561F)",
          }}
        >
          <span className="w-11 h-11 rounded-full bg-white/25 flex items-center justify-center">
            <Crown className="w-6 h-6" />
          </span>
          <div>
            <h2 className="text-3xl font-bold leading-tight">Dziths Chess</h2>
            <p className="text-sm opacity-90 mt-2">
              Kelola kelas, buku, dan pesanan dari satu dashboard.
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 flex flex-col justify-center">
          <h1 className="text-3xl font-bold text-neutral-900">Selamat datang</h1>
          <p className="text-sm text-neutral-500 mt-1 mb-6">Masuk untuk membuka dashboard admin.</p>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2">
              {error}
            </div>
          )}

          <label className="block text-xs text-neutral-500 mb-1">Email</label>
          <div className="relative mb-4">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>

          <label className="block text-xs text-neutral-500 mb-1">Password</label>
          <div className="relative mb-6">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-neutral-900 hover:bg-neutral-700 disabled:opacity-60 text-white font-semibold rounded-full py-3 transition"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Masuk..." : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
