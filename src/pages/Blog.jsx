import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Clock,
  Calendar,
  User,
  ArrowLeft,
  ArrowRight,
  Share2,
  BookOpen,
  Crown,
} from "lucide-react";
import ModernNav from "../components/common/ModernNav";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import { supabase } from "../utils/supabase";
import { sanitizeBlogHtml } from "../utils/blogContent";
import heroBg from "../assets/chess-bg3.jpg";
import fallbackCover from "../assets/chess-bg2.jpg";

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

const goBlog = (href) => {
  window.history.pushState({}, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "instant" });
};

function Blog({ slug }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("All");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    supabase
      .from("blogs")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .order("id", { ascending: false })
      .then(({ data }) => {
        setPosts(data || []);
        setLoading(false);
      });
  }, []);

  const categories = useMemo(
    () => [
      "All",
      ...new Set(posts.map((p) => p.category).filter(Boolean)),
    ],
    [posts],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter(
      (p) =>
        (selectedCat === "All" || p.category === selectedCat) &&
        (!q ||
          `${p.title} ${p.excerpt} ${p.category} ${p.author}`
            .toLowerCase()
            .includes(q)),
    );
  }, [posts, search, selectedCat]);

  const activePost = useMemo(
    () => (slug ? posts.find((p) => p.slug === slug) : null),
    [posts, slug],
  );

  const relatedPosts = useMemo(
    () =>
      activePost
        ? posts.filter((p) => p.id !== activePost.id).slice(0, 3)
        : [],
    [posts, activePost],
  );

  const handleShare = async (post) => {
    const url = window.location.origin + `/blog/${post.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title, text: post.excerpt, url });
        return;
      } catch {
        // fallback ke clipboard
      }
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Tampilan Baca Artikel (/blog/:slug)
  if (slug) {
    return (
      <div className="bg-black font-serif min-h-screen text-white overflow-x-hidden">
        <ModernNav />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-16">
          <button
            onClick={() => goBlog("/blog")}
            className="mb-8 inline-flex items-center gap-2 text-sm text-gray-300 hover:text-yellow-400 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Blog
          </button>

          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="w-28 h-6 bg-white/10 rounded-full" />
              <div className="w-3/4 h-10 bg-white/15 rounded-xl" />
              <div className="w-1/2 h-4 bg-white/10 rounded" />
              <div className="w-full aspect-video bg-white/10 rounded-2xl" />
              <div className="space-y-3 pt-4">
                <div className="w-full h-4 bg-white/10 rounded" />
                <div className="w-full h-4 bg-white/10 rounded" />
                <div className="w-5/6 h-4 bg-white/10 rounded" />
              </div>
            </div>
          ) : !activePost ? (
            <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-10 text-center">
              <BookOpen className="w-12 h-12 text-yellow-400 mx-auto mb-3" />
              <h2 className="text-2xl font-bold mb-2">Artikel Tidak Ditemukan</h2>
              <p className="text-gray-400 mb-6">
                Artikel yang Anda cari mungkin sudah dihapus atau belum diterbitkan.
              </p>
              <button
                onClick={() => goBlog("/blog")}
                className="bg-yellow-400 hover:bg-yellow-300 text-black font-semibold px-6 py-2.5 rounded-xl"
              >
                Lihat Semua Artikel
              </button>
            </div>
          ) : (
            <article>
              <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-gray-300">
                <span className="px-3 py-1 rounded-full bg-yellow-400 text-black font-semibold">
                  {activePost.category}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-yellow-400" />
                  {fmtDate(activePost.published_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-yellow-400" />
                  {activePost.read_time} menit baca
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-yellow-400" />
                  {activePost.author}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold leading-tight mb-4">
                {activePost.title}
              </h1>

              {activePost.excerpt && (
                <p className="text-lg text-gray-300 leading-relaxed mb-6 border-l-4 border-yellow-400 pl-4">
                  {activePost.excerpt}
                </p>
              )}

              <div className="rounded-2xl overflow-hidden border border-white/10 mb-8 aspect-video bg-zinc-900">
                <img
                  src={activePost.cover || fallbackCover}
                  alt={activePost.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div
                className="blog-prose bg-zinc-900/60 border border-white/10 rounded-2xl p-6 sm:p-10 text-base sm:text-lg"
                dangerouslySetInnerHTML={{
                  __html: sanitizeBlogHtml(activePost.content),
                }}
              />

              <div className="flex items-center justify-between flex-wrap gap-4 mt-8 pt-6 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center">
                    <Crown className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{activePost.author}</div>
                    <div className="text-xs text-gray-400">Dziths Chess Academy</div>
                  </div>
                </div>

                <button
                  onClick={() => handleShare(activePost)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm transition"
                >
                  <Share2 className="w-4 h-4 text-yellow-400" />
                  {copied ? "Link Tersalin!" : "Bagikan Artikel"}
                </button>
              </div>

              {relatedPosts.length > 0 && (
                <div className="mt-14">
                  <h3 className="text-2xl font-bold mb-6">Artikel Lainnya</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {relatedPosts.map((rp) => (
                      <div
                        key={rp.id}
                        onClick={() => goBlog(`/blog/${rp.slug}`)}
                        className="cursor-pointer group bg-zinc-900/80 border border-white/10 hover:border-yellow-400/40 rounded-2xl overflow-hidden transition"
                      >
                        <div className="h-40 overflow-hidden bg-zinc-800">
                          <img
                            src={rp.cover || fallbackCover}
                            alt={rp.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <div className="p-4">
                          <span className="text-xs text-yellow-400 font-medium">
                            {rp.category}
                          </span>
                          <h4 className="font-bold text-white mt-1 line-clamp-2 group-hover:text-yellow-400 transition">
                            {rp.title}
                          </h4>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          )}
        </div>

        <Footer />
        <Cart />
      </div>
    );
  }

  // Tampilan Daftar Blog (/blog)
  return (
    <div className="bg-black font-serif min-h-screen text-white overflow-x-hidden">
      <ModernNav />

      {/* Hero Section */}
      <div
        style={{
          backgroundImage: `url(${heroBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className="relative min-h-[55vh] flex items-center justify-center overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black" />
        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
          <h1 className="text-4xl md:text-6xl font-bold mb-5 tracking-tight">
            Blog & Artikel Catur
          </h1>
          <p className="text-lg md:text-xl text-gray-300 leading-relaxed">
            Pelajari teori pembukaan, taktik middlegame, teknik endgame, serta
            tips persiapan turnamen langsung dari Coach Dziths.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-10">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari artikel catur..."
              className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/15 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-yellow-400 transition"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  selectedCat === cat
                    ? "bg-yellow-400 text-black font-semibold"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                {cat === "All" ? "Semua" : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Skeleton Loading */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-zinc-900/80 rounded-2xl border border-white/10 overflow-hidden animate-pulse"
              >
                <div className="h-48 bg-white/10" />
                <div className="p-6 space-y-3">
                  <div className="w-24 h-5 bg-white/10 rounded-full" />
                  <div className="w-4/5 h-6 bg-white/15 rounded-lg" />
                  <div className="w-full h-14 bg-white/5 rounded-lg" />
                  <div className="w-32 h-4 bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-zinc-900/70 border border-white/10 rounded-2xl p-12 text-center max-w-md mx-auto">
            <BookOpen className="w-12 h-12 text-yellow-400 mx-auto mb-3" />
            <h3 className="text-xl font-bold mb-2">Belum Ada Artikel</h3>
            <p className="text-gray-400 text-sm">
              Tidak ada artikel yang cocok dengan pencarian atau kategori yang dipilih.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((post) => (
              <article
                key={post.id}
                onClick={() => goBlog(`/blog/${post.slug}`)}
                className="group cursor-pointer bg-zinc-900/80 border border-white/10 hover:border-yellow-400/50 rounded-2xl overflow-hidden shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col"
              >
                <div className="relative h-52 overflow-hidden bg-zinc-800">
                  <img
                    src={post.cover || fallbackCover}
                    alt={post.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-400 text-black shadow">
                      {post.category}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-yellow-400" />
                        {fmtDate(post.published_at)}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-yellow-400" />
                        {post.read_time} mnt baca
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-white mb-2.5 group-hover:text-yellow-400 transition line-clamp-2">
                      {post.title}
                    </h2>

                    <p className="text-sm text-gray-300 leading-relaxed line-clamp-3 mb-5">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between text-sm">
                    <span className="text-gray-400 text-xs">{post.author}</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-yellow-400 group-hover:translate-x-1 transition">
                      Baca Artikel <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Footer />
      <Cart />
    </div>
  );
}

export default Blog;
