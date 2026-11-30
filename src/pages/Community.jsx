import { useEffect, useState } from "react";
import ModernNav from "../components/common/ModernNav";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import {
  MessageCircle,
  Users,
  ExternalLink,
  Globe,
  Newspaper,
  Crown,
  Zap,
  Loader2,
} from "lucide-react";
import chessBg3 from "../assets/card-comunity.jpg";
import coursebg from "../assets/bg-chess-comunity.jpg";
import { supabase } from "../utils/supabase";
import { useSiteSettings } from "../hooks/useSiteSettings";

export const COMMUNITY_ICONS = {
  crown: Crown,
  message: MessageCircle,
  newspaper: Newspaper,
  users: Users,
  globe: Globe,
};

function Community() {
  const [communityItems, setCommunityItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { whatsapp_number: whatsappNumber } = useSiteSettings();

  useEffect(() => {
    supabase
      .from("communities")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true })
      .then(({ data }) => {
        setCommunityItems(data || []);
        setLoading(false);
      });
  }, []);

  const getCardBackground = () => ({
    backgroundImage: `url(${chessBg3})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  });

  const getCardClasses = () =>
    "group bg-black/70 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl overflow-hidden transition-all duration-300 hover:transform hover:scale-[1.02] hover:border-white/20 hover:shadow-2xl relative";

  const getStatusColor = (status) =>
    status === "Active"
      ? "bg-green-500/90 text-white"
      : "bg-yellow-500/90 text-black";

  const handleLinkClick = (link) => {
    if (!link || link === "#") {
      alert("Coming Soon! Fitur ini akan segera hadir.");
      return;
    }
    window.open(link, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="bg-black font-serif min-h-screen overflow-x-hidden">
      <ModernNav />

      {/* Hero Section */}
      <div
        style={{
          backgroundImage: `url(${coursebg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className="relative min-h-[60vh] flex items-center justify-center overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black"></div>
        <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight animate-fade-in">
            Komunitas Catur
          </h1>
          <p className="text-lg md:text-xl text-gray-300 leading-relaxed animate-fade-in-up">
            Bergabunglah dengan komunitas catur kami! Temukan teman bermain,
            diskusi strategi, ikuti turnamen, dan dapatkan update terbaru dari
            dunia catur.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">
            Pilih Platform Komunitas
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Kami hadir di berbagai platform untuk memudahkan kamu terhubung
            dengan sesama pecinta catur. Pilih platform favoritmu!
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-zinc-900/80 rounded-2xl border border-white/10 p-6 space-y-4 animate-pulse"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/10 rounded-xl" />
                    <div className="space-y-2">
                      <div className="w-36 h-5 bg-white/15 rounded" />
                      <div className="w-24 h-3.5 bg-white/10 rounded" />
                    </div>
                  </div>
                  <div className="w-16 h-6 bg-white/10 rounded-full" />
                </div>
                <div className="w-full h-12 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-4 bg-white/10 rounded" />
                  <div className="h-4 bg-white/10 rounded" />
                  <div className="h-4 bg-white/10 rounded" />
                  <div className="h-4 bg-white/10 rounded" />
                </div>
                <div className="w-full h-11 bg-white/15 rounded-xl" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {communityItems.map((item) => {
              const Icon = COMMUNITY_ICONS[item.icon] || Crown;
              const features = Array.isArray(item.features) ? item.features : [];

              return (
                <div
                  key={item.id}
                  className={getCardClasses()}
                  style={getCardBackground()}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/70 to-black/80"></div>

                  {/* Card Header */}
                  <div className="p-6 border-b border-white/10 relative z-10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-yellow-600 rounded-xl">
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-white group-hover:text-yellow-400 transition-colors">
                            {item.title}
                          </h4>
                          <p className="text-sm text-gray-400">{item.members}</p>
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                          item.status,
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-white/80 text-sm leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Card Content */}
                  <div className="p-6 relative z-10">
                    {features.length > 0 && (
                      <div className="mb-6">
                        <h5 className="text-white font-semibold mb-3 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-yellow-400" />
                          Fitur Utama
                        </h5>
                        <div className="grid grid-cols-2 gap-2">
                          {features.map((feature, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-2 text-sm text-white/70"
                            >
                              <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                              {feature}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <button
                      onClick={() => handleLinkClick(item.link)}
                      disabled={item.status === "Coming Soon"}
                      className={`w-full py-3 px-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${
                        item.status === "Active"
                          ? "bg-gradient-to-r from-white to-gray-200 hover:from-gray-200 hover:to-gray-300 text-black transform hover:scale-105"
                          : "bg-gray-600 text-gray-300 cursor-not-allowed opacity-75"
                      }`}
                    >
                      {item.status === "Active" ? (
                        <>
                          <ExternalLink className="w-5 h-5" />
                          Bergabung Sekarang
                        </>
                      ) : (
                        <>
                          <Users className="w-5 h-5" />
                          Coming Soon
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Additional Info */}
        <div className="mt-12 text-center">
          <div className="bg-black/50 backdrop-blur-md rounded-xl p-6 border border-white/20">
            <h3 className="text-xl font-bold text-white mb-3">
              Ada Pertanyaan?
            </h3>
            <p className="text-gray-400 mb-4">
              Jika ada pertanyaan tentang komunitas atau butuh bantuan
              bergabung, jangan ragu untuk menghubungi kami.
            </p>
            <button
              onClick={() => {
                window.open(`https://wa.me/${whatsappNumber}`, "_blank");
              }}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 flex items-center gap-2 mx-auto"
            >
              <MessageCircle className="w-5 h-5" />
              Hubungi Admin
            </button>
          </div>
        </div>
      </div>

      <Footer />
      <Cart />
    </div>
  );
}

export default Community;
