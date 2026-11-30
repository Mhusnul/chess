import React, { useState, useMemo } from "react";
import ModernNav from "../components/common/ModernNav";
import Footer from "../components/layout/Footer";
import Cart from "../components/common/Cart";
import { useCourseData } from "../hooks/useCourseDataFixed";
import useCartStore from "../store/cartStore";
import useToast from "../hooks/useToast.jsx";
import {
  Clock,
  Users,
  Award,
  ShoppingCart,
  ArrowLeft,
  Loader,
  AlertCircle,
  Filter,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Crown,
  Zap,
  Target,
  BookOpen,
} from "lucide-react";
import coursebg from "../assets/course-bg.jpg";
import chessBg3 from "../assets/chess-bg3.jpg";

function Class() {
  // Existing state and hooks
  const { courses, loading, error, refetch } = useCourseData();
  const { addToCart } = useCartStore();
  const { showToast, ToastComponent } = useToast();

  const [selectedClassType, setSelectedClassType] = useState(null);
  const [expandedCards, setExpandedCards] = useState(new Set());

  // Define class types with their corresponding filter categories
  const classTypes = [
    {
      id: "beginner",
      name: "Beginner Class",
      title: "Kelas Pemula",
      description: "Untuk pemula yang baru memulai perjalanan catur mereka",
      icon: BookOpen,
      color: "from-blue-600 to-blue-700",
      borderColor: "border-blue-500",
      dbType: "beginner",
    },
    {
      id: "intermediate",
      name: "Intermediate Class",
      title: "Kelas Menengah",
      description: "Untuk pemain dengan pengalaman dasar yang ingin berkembang",
      icon: Target,
      color: "from-purple-600 to-purple-700",
      borderColor: "border-purple-500",
      dbType: "intermediate",
    },
    {
      id: "pro",
      name: "Pro Class",
      title: "Kelas Profesional",
      description:
        "Untuk pemain kompetitif yang ingin menguasai strategi tingkat lanjut",
      icon: Zap,
      color: "from-orange-600 to-orange-700",
      borderColor: "border-orange-500",
      dbType: "pro",
    },
    {
      id: "exclusive",
      name: "Exclusive Class",
      title: "Kelas Eksklusif",
      description:
        "Akses premium dengan bimbingan personal dan materi eksklusif",
      icon: Crown,
      color: "from-yellow-600 to-yellow-700",
      borderColor: "border-yellow-500",
      dbType: "offline",
    },
  ];

  // Handle class selection
  const handleSelectClass = (classType) => {
    setSelectedClassType(classType);
    // Scroll to courses section
    setTimeout(() => {
      document
        .querySelector("[data-courses-section]")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // Existing functionality
  const toggleExpand = (courseId) => {
    const newExpanded = new Set(expandedCards);
    if (newExpanded.has(courseId)) {
      newExpanded.delete(courseId);
    } else {
      newExpanded.add(courseId);
    }
    setExpandedCards(newExpanded);
  };

  // Get card background style - same for all cards
  const getCardBackground = () => {
    return {
      backgroundImage: `url(${chessBg3})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  };

  // Get card classes - same for all cards
  const getCardClasses = () => {
    return "group bg-black/70 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl overflow-hidden transition-all duration-300 hover:transform hover:scale-[1.02] hover:border-white/20 hover:shadow-2xl relative";
  };

  const filteredCourses = useMemo(() => {
    if (!selectedClassType) return courses;
    return courses.filter((course) => course.classType === selectedClassType.dbType);
  }, [courses, selectedClassType]);

  const handleAddToCart = (course) => {
    const cartItem = {
      id: `course-${course.id}`,
      title: course.title,
      price: course.price,
      img: coursebg,
      author: "Chess Academy",
      category: "Course",
      type: "course",
    };

    addToCart(cartItem);
    showToast(`"${course.title}" ditambahkan ke keranjang!`, "success");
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
            Pilih Kelas Chess Anda
          </h1>
          <p className="text-lg md:text-xl text-gray-300 leading-relaxed animate-fade-in-up">
            Pilih level kelas yang sesuai dengan kemampuan Anda untuk memulai
            perjalanan pembelajaran catur yang sempurna.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <ToastComponent />

        {/* Class Selection Grid */}
        <div className="mb-12">
          {/* Class Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {classTypes.map((classType) => {
              const IconComponent = classType.icon;
              return (
                <div
                  key={classType.id}
                  onClick={() => handleSelectClass(classType)}
                  className={`group cursor-pointer bg-gradient-to-br ${classType.color} rounded-2xl border-2 ${classType.borderColor} shadow-xl overflow-hidden transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl`}
                >
                  {/* Content */}
                  <div className="relative z-10 p-8 h-full flex flex-col justify-between">
                    {/* Icon */}
                    <div className="mb-6">
                      <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center group-hover:bg-white/30 transition-all duration-300 transform group-hover:scale-110">
                        <IconComponent className="w-8 h-8 text-white" />
                      </div>
                    </div>

                    {/* Text Content */}
                    <div className="flex-1">
                      <h3 className="text-2xl md:text-xl font-bold text-white mb-2">
                        {classType.title}
                      </h3>
                      <p className="text-white/90 text-sm md:text-base leading-relaxed">
                        {classType.description}
                      </p>
                    </div>

                    {/* Bottom Section */}
                    <div className="mt-8 pt-6 border-t border-white/20">
                      <button className="w-full bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-300 transform group-hover:translate-y-[-2px] flex items-center justify-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        Lihat Kelas
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Separator */}
        <div className="my-12 flex items-center gap-4">
          <div className="flex-1 h-px bg-gradient-to-r from-white/0 via-white/20 to-white/0"></div>
          <span className="text-white/60 text-sm">Atau lihat detail kelas</span>
          <div className="flex-1 h-px bg-gradient-to-r from-white/0 via-white/20 to-white/0"></div>
        </div>

        {/* Course List */}
        <div className="mb-8" data-courses-section>
          {/* Category Filter */}
          {selectedClassType && (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-white">
              <span className="text-sm text-gray-300">
                Menampilkan: <b className="text-yellow-400">{selectedClassType.title}</b> ({filteredCourses.length} paket)
              </span>
              <button
                onClick={() => setSelectedClassType(null)}
                className="text-sm px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition"
              >
                Tampilkan Semua Kelas
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-zinc-900/80 rounded-2xl border border-white/10 p-6 space-y-4 animate-pulse"
                >
                  <div className="w-28 h-6 bg-white/10 rounded-full" />
                  <div className="w-44 h-7 bg-white/15 rounded-lg" />
                  <div className="w-36 h-8 bg-yellow-400/20 rounded-lg" />
                  <div className="h-px bg-white/10 my-2" />
                  <div className="w-48 h-4 bg-white/10 rounded" />
                  <div className="w-40 h-4 bg-white/10 rounded" />
                  <div className="w-full h-24 bg-white/5 rounded-xl" />
                  <div className="w-full h-12 bg-white/15 rounded-xl" />
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="flex justify-center items-center py-16">
              <div className="bg-gradient-to-br from-black/80 to-black/40 backdrop-blur-xl rounded-2xl p-8 border border-red-500/20 text-center max-w-md">
                <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-600" />
                <h3 className="text-xl font-bold text-white mb-2">
                  Gagal Memuat Data
                </h3>
                <p className="text-gray-400 mb-6">{error}</p>
                <button
                  onClick={refetch}
                  className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-medium transition-all duration-300 transform hover:scale-105"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          )}

          {/* Course Grid */}
          {!loading && !error && filteredCourses.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {filteredCourses.map((courseItem) => (
                <div
                  key={courseItem.id}
                  className={getCardClasses()}
                  style={getCardBackground()}
                >
                  {/* Background overlay */}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/70 to-black/80"></div>

                  {/* Course Header */}
                  <div className="p-6 border-b border-white/10 relative z-10">
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-500/90 text-black backdrop-blur-sm shadow-lg">
                        📚 {courseItem.category}
                      </span>
                    </div>
                    <h4 className="text-xl font-bold text-white mb-3 capitalize group-hover:text-yellow-400 transition-colors">
                      {courseItem.title}
                    </h4>

                    <div className="text-2xl font-bold text-yellow-400 group-hover:text-yellow-300 transition-colors">
                      {courseItem.priceDisplay}
                    </div>
                  </div>

                  {/* Course Details */}
                  <div className="p-6 space-y-4 relative z-10">
                    <div className="flex items-center gap-3 text-white">
                      <Clock className="w-5 h-5 text-red-500" />
                      <span className="text-sm">
                        {courseItem.pertemuan} • {courseItem.jamPelatihan}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-white">
                      <Users className="w-5 h-5 text-blue-500" />
                      <span className="text-sm">{courseItem.keterangan}</span>
                    </div>

                    {courseItem.promo && (
                      <div className="flex items-center gap-3 text-yellow-400">
                        <Award className="w-5 h-5" />
                        <span className="text-sm">
                          {courseItem.promo.replace(/\"/g, "")}
                        </span>
                      </div>
                    )}

                    {courseItem.syarat && (
                      <div className="flex items-center gap-3 text-white">
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-sm">{courseItem.syarat}</span>
                      </div>
                    )}

                    {/* Materi Preview */}
                    <div className="bg-black/55 rounded-xl p-4">
                      <p className="text-sm font-medium text-white mb-2">
                        Materi:
                      </p>
                      <div className="text-sm text-white">
                        <div
                          className={`whitespace-pre-line transition-all duration-300 ${
                            expandedCards.has(courseItem.id)
                              ? ""
                              : "line-clamp-3"
                          }`}
                        >
                          {courseItem.materi}
                        </div>
                        {courseItem.materi &&
                          courseItem.materi.length > 150 && (
                            <button
                              onClick={() => toggleExpand(courseItem.id)}
                              className="flex items-center gap-1 mt-2 text-yellow-400 hover:text-yellow-300 transition-colors text-sm font-medium group"
                            >
                              {expandedCards.has(courseItem.id) ? (
                                <>
                                  <ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                                  Tutup
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                                  Selengkapnya
                                </>
                              )}
                            </button>
                          )}
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => handleAddToCart(courseItem)}
                      className="w-full bg-gradient-to-r from-white to-gray-200 hover:from-gray-200 hover:to-gray-300 text-black px-6 py-4 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-2 group"
                    >
                      <ShoppingCart className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      Daftar Kelas
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No Results */}
          {!loading &&
            !error &&
            courses.length > 0 &&
            filteredCourses.length === 0 && (
              <div className="text-center py-16">
                <div className="bg-black/50 backdrop-blur-md rounded-xl p-8 max-w-md mx-auto border border-white/20 shadow-xl">
                  <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-600" />
                  <h3 className="text-2xl font-bold mb-4 text-white">
                    Belum Ada Kelas untuk {selectedClassType?.title}
                  </h3>
                  <p className="text-white/80 mb-6">
                    Tidak ada kelas yang tersedia untuk kategori yang dipilih.
                  </p>
                  <button
                    onClick={() => setSelectedClassType(null)}
                    className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 px-6 py-3 rounded-xl transition-all duration-300 text-white font-semibold transform hover:scale-105"
                  >
                    Lihat Semua Kelas
                  </button>
                </div>
              </div>
            )}

          {/* Empty State */}
          {!loading && !error && courses.length === 0 && (
            <div className="text-center py-16">
              <div className="bg-black/50 backdrop-blur-md rounded-xl p-8 max-w-md mx-auto border border-white/20 shadow-xl">
                <AlertCircle className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-2xl font-bold mb-4 text-white">
                  Tidak Ada Kelas
                </h3>
                <p className="text-white/80">
                  Belum ada kelas yang tersedia saat ini.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
      <Cart />
    </div>
  );
}

export default Class;
