import React, { useEffect, useState } from "react";
import useCartStore from "../store/cartStore";
import qrisImg from "../assets/qris.jpeg";
import ModernNav from "../components/common/ModernNav";
import Footer from "../components/layout/Footer";
import PageHeroBlock from "../components/reactbits/PageHeroBlock";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import StarBorder from "../components/reactbits/StarBorder";
import { Plus, Minus, Trash2, ArrowLeft, Check, ShoppingBag, Lock, UserCheck } from "lucide-react";
import { supabase } from "../utils/supabase";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { useAuth } from "../hooks/useAuth";
import { evaluateCoursePromo } from "../hooks/useCourseDataFixed";

const spaNavigate = (href) => {
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

const Checkout = () => {
  const { whatsapp_number: whatsappNumber } = useSiteSettings();
  const { user, profile, loading: authLoading } = useAuth();
  const {
    items,
    getTotalPrice,
    clearCart,
    updateQuantity,
    removeFromCart,
    syncItemPrices,
  } = useCartStore();

  const [currentStep, setCurrentStep] = useState(1); // 1: Form, 2: Payment, 3: Success
  const [customerData, setCustomerData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [paymentProof, setPaymentProof] = useState(null);
  const [orderCode, setOrderCode] = useState("");
  const [isFirstTimeCourseBuyer, setIsFirstTimeCourseBuyer] = useState(null);

  const courseIdsKey = items
    .filter((item) => String(item.id).startsWith("course-"))
    .map((item) => Number(String(item.id).slice(7)))
    .filter((id) => Number.isFinite(id) && id > 0)
    .sort((a, b) => a - b)
    .join(",");

  useEffect(() => {
    if (!courseIdsKey) return;
    const ids = courseIdsKey.split(",").map(Number);
    let cancelled = false;

    const syncCoursePromos = async () => {
      const { data, error } = await supabase
        .from("courses")
        .select(
          "id, title, price, promo, promo_active, promo_label, promo_discount_type, promo_discount_value, promo_bonus_sessions, promo_first_time_only, promo_start_at, promo_end_at",
        )
        .in("id", ids)
        .eq("is_active", true);
      if (cancelled || error || !data) return;

      const updates = {};
      for (const row of data) {
        const promo = evaluateCoursePromo(row);
        updates[`course-${row.id}`] = {
          title: row.title,
          price: promo.effectivePrice,
          originalPrice: promo.hasDiscount ? promo.originalPrice : null,
          promoBadge: promo.hasPromo ? promo.promoBadge : null,
          bonusSessions: promo.bonusSessions,
          promoFirstTimeOnly: promo.promoFirstTimeOnly,
        };
      }
      syncItemPrices(updates);
    };

    syncCoursePromos();
    return () => {
      cancelled = true;
    };
  }, [courseIdsKey, syncItemPrices]);

  useEffect(() => {
    if (!user || !courseIdsKey) {
      setIsFirstTimeCourseBuyer(null);
      return;
    }
    let cancelled = false;
    supabase.rpc("is_first_time_course_buyer").then(({ data, error }) => {
      if (!cancelled && !error) {
        setIsFirstTimeCourseBuyer(Boolean(data));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, courseIdsKey]);

  const bonusSummary = React.useMemo(() => {
    let firstTimeConsumed = false;
    const byItemId = {};
    let totalBonusSessions = 0;

    for (const item of items) {
      const isCourse =
        item.type === "course" || String(item.id).startsWith("course-");
      const rawBonus = Number(item.bonusSessions) || 0;
      if (!isCourse || rawBonus <= 0) {
        byItemId[item.id] = { granted: 0, status: "none" };
        continue;
      }
      if (item.promoFirstTimeOnly) {
        if (!user) {
          byItemId[item.id] = { granted: 0, status: "login_required" };
        } else if (isFirstTimeCourseBuyer === false) {
          byItemId[item.id] = { granted: 0, status: "already_purchased" };
        } else if (isFirstTimeCourseBuyer === true && !firstTimeConsumed) {
          firstTimeConsumed = true;
          byItemId[item.id] = { granted: rawBonus, status: "granted" };
          totalBonusSessions += rawBonus;
        } else if (firstTimeConsumed) {
          byItemId[item.id] = { granted: 0, status: "once_per_order" };
        } else {
          byItemId[item.id] = { granted: 0, status: "checking" };
        }
      } else {
        byItemId[item.id] = { granted: rawBonus, status: "granted" };
        totalBonusSessions += rawBonus;
      }
    }
    return { byItemId, totalBonusSessions };
  }, [items, user, isFirstTimeCourseBuyer]);

  useEffect(() => {
    if (!user) return;
    setCustomerData((prev) => ({
      ...prev,
      name:
        prev.name ||
        profile?.full_name ||
        user.user_metadata?.full_name ||
        "",
      email: prev.email || user.email || profile?.email || "",
      phone:
        prev.phone || profile?.phone || user.user_metadata?.phone || "",
      address: prev.address || profile?.address || "",
    }));
  }, [user, profile]);

  const handleQuantityChange = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
    } else {
      updateQuantity(itemId, newQuantity);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCustomerData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setCurrentStep(2);
  };

  const handlePaymentProof = (e) => {
    const file = e.target.files[0];
    setPaymentProof(file);
  };

  const handleFinalSubmit = async () => {
    if (!user) {
      spaNavigate("/login?redirect=/checkout");
      return;
    }
    setIsLoading(true);

    try {
      // 1. Upload bukti bayar ke bucket privat (nama file acak)
      const extMap = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "application/pdf": "pdf",
      };
      const ext = extMap[paymentProof.type];
      if (!ext) throw new Error("Format bukti bayar harus JPG, PNG, WebP, atau PDF.");
      if (paymentProof.size > 5 * 1024 * 1024) {
        throw new Error("Ukuran bukti bayar maksimal 5 MB.");
      }
      const proofPath = `${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("payment-proofs")
        .upload(proofPath, paymentProof, { contentType: paymentProof.type });
      if (uploadError) {
        throw new Error("Gagal mengunggah bukti bayar: " + uploadError.message);
      }

      // 2. Simpan pesanan (harga dihitung ulang di server)
      const orderItems = items.map((item) => {
        const isCourse = String(item.id).startsWith("course-");
        return {
          type: isCourse ? "course" : "book",
          id: Number(isCourse ? String(item.id).slice(7) : item.id),
          quantity: item.quantity,
        };
      });

      const { data, error: orderError } = await supabase.rpc("create_order", {
        p_customer: {
          name: customerData.name,
          email: customerData.email,
          phone: customerData.phone,
          address: customerData.address,
          notes: customerData.notes,
        },
        p_items: orderItems,
        p_proof_path: proofPath,
      });
      if (orderError) throw new Error(orderError.message);

      const order = Array.isArray(data) ? data[0] : data;
      const orderId = order.order_code;
      setOrderCode(orderId);

      // 3. Notifikasi ke WhatsApp admin
      const shortMessage = encodeURIComponent(
        `*PESANAN BARU*\n\n` +
          `Order ID: ${orderId}\n` +
          `Nama: ${customerData.name}\n` +
          `HP: ${customerData.phone}\n` +
          `Total: Rp ${Number(order.total_amount).toLocaleString("id-ID")}\n\n` +
          `Bukti pembayaran sudah dikirim.\n` +
          `Terima kasih!`,
      );

      window.open(`https://wa.me/${whatsappNumber}?text=${shortMessage}`, "_blank");
      clearCart();
      setCurrentStep(3);
    } catch (error) {
      console.error("Error submitting order:", error);
      alert(error.message || "Terjadi kesalahan saat menyimpan pesanan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const goBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      window.history.back();
    }
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(price);

  const inputCls =
    "w-full px-4 py-3 bg-white/[0.04] border border-white/10 rounded-2xl text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/35 transition";

  // Empty Cart State
  if (items.length === 0 && currentStep !== 3) {
    return (
      <div className="bg-[#060010] text-white font-jakarta min-h-screen flex flex-col">
        <ModernNav />
        <div className="flex-1 flex items-center justify-center pt-24 pb-16 px-4">
          <SpotlightCard className="p-8 sm:p-10 text-center max-w-md w-full">
            <div className="relative z-10">
              <div className="w-16 h-16 rounded-3xl bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto mb-5">
                <ShoppingBag className="w-7 h-7 text-white/50" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Keranjang Kosong</h2>
              <p className="text-sm text-white/55 mb-6">
                Belum ada kelas atau buku di keranjang Anda.
              </p>
              <StarBorder
                as="button"
                type="button"
                onClick={goBack}
                innerClassName="px-7 py-3 text-sm"
                color="#ffffff"
              >
                Kembali Belanja
              </StarBorder>
            </div>
          </SpotlightCard>
        </div>
        <Footer />
      </div>
    );
  }

  // Step 3: Success Page
  if (currentStep === 3) {
    return (
      <div className="bg-[#060010] text-white font-jakarta min-h-screen flex flex-col">
        <ModernNav />
        <div className="flex-1 flex items-center justify-center pt-24 pb-16 px-4">
          <SpotlightCard
            className="p-8 sm:p-10 text-center max-w-md w-full"
            spotlightColor="rgba(177, 158, 239, 0.18)"
          >
            <div className="relative z-10">
              <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-400/30 rounded-full flex items-center justify-center mx-auto mb-5">
                <Check className="w-8 h-8 text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Pesanan Berhasil!</h2>
              {orderCode && (
                <p className="mb-4 text-xs font-mono bg-white/[0.08] border border-white/15 inline-block px-3.5 py-1 rounded-full text-[#B19EEF]">
                  {orderCode}
                </p>
              )}
              <p className="mb-7 text-white/65 text-sm leading-relaxed">
                Terima kasih! Pesanan dan bukti pembayaran sudah tersimpan dan
                saat ini berstatus{" "}
                <strong className="text-amber-300">Menunggu Verifikasi Admin</strong>{" "}
                di CMS. Setelah dikonfirmasi, paket kelas, e-book PDF, dan kuota
                booking jadwalmu otomatis tampil di halaman Akun Saya.
              </p>
              <div className="flex flex-col gap-3">
                <StarBorder
                  as="button"
                  type="button"
                  onClick={() => spaNavigate("/account?tab=orders")}
                  className="w-full"
                  innerClassName="w-full px-7 py-3 text-sm"
                  color="#B19EEF"
                >
                  Lihat Riwayat &amp; Akun Saya
                </StarBorder>
                <button
                  type="button"
                  onClick={() => spaNavigate("/")}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-sm font-medium text-white/80 hover:bg-white/[0.08] hover:text-white"
                >
                  Kembali ke Beranda
                </button>
              </div>
            </div>
          </SpotlightCard>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-[#060010] text-white font-jakarta min-h-screen w-full overflow-x-hidden">
      <ModernNav />

      <PageHeroBlock
        compact
        eyebrow="Secure Checkout"
        title="Checkout Pembelian"
        subtitle="Selesaikan pesanan kelas atau buku catur Anda dengan cepat dan aman."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        {/* Back + Progress */}
        <div className="mb-8">
          <button
            onClick={goBack}
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full bg-white/[0.06] border border-white/10 text-white/80 hover:text-white mb-6 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali
          </button>

          <SpotlightCard className="p-5 sm:p-6">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4">
              {[
                { step: 1, label: "Data Pelanggan" },
                { step: 2, label: "Pembayaran" },
                { step: 3, label: "Selesai" },
              ].map((s, idx) => (
                <React.Fragment key={s.step}>
                  <div
                    className={`flex items-center gap-2.5 ${
                      currentStep >= s.step ? "text-white" : "text-white/40"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${
                        currentStep >= s.step
                          ? "bg-white text-[#060010] border-white"
                          : "bg-white/[0.05] border-white/15"
                      }`}
                    >
                      {s.step}
                    </div>
                    <span className="font-semibold text-sm">{s.label}</span>
                  </div>
                  {idx < 2 && (
                    <div className="hidden sm:flex flex-1 h-px bg-white/15">
                      <div
                        className={`h-full bg-[#B19EEF] transition-all duration-300 ${
                          currentStep > s.step ? "w-full" : "w-0"
                        }`}
                      />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </SpotlightCard>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 w-full">
          {/* Left Side */}
          <div className="space-y-6 w-full">
            {currentStep === 1 && (
              <SpotlightCard className="p-6 sm:p-7">
                <div className="relative z-10">
                  {authLoading ? (
                    <div className="space-y-4 py-6">
                      <div className="h-6 w-44 animate-pulse rounded bg-white/10" />
                      <div className="h-12 w-full animate-pulse rounded-2xl bg-white/[0.06]" />
                      <div className="h-12 w-full animate-pulse rounded-2xl bg-white/[0.06]" />
                      <div className="h-12 w-full animate-pulse rounded-2xl bg-white/[0.06]" />
                    </div>
                  ) : !user ? (
                    <div className="py-4 text-center">
                      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#B19EEF]/35 bg-[#B19EEF]/15">
                        <Lock className="h-6 w-6 text-[#B19EEF]" />
                      </div>
                      <h2 className="font-instrument-serif text-3xl text-[#fafafa]">
                        Masuk untuk Melanjutkan Checkout
                      </h2>
                      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/65">
                        Setiap pesanan buku dan kelas tersimpan otomatis ke
                        akunmu agar kamu bisa memantau verifikasi admin, melihat
                        riwayat pembelian, serta memilih jadwal latihan.
                      </p>
                      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => spaNavigate("/login?redirect=/checkout")}
                          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#fafafa] px-5 text-sm font-semibold text-[#0a0a0a] transition hover:bg-neutral-200"
                        >
                          Masuk ke Akun
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            spaNavigate("/register?redirect=/checkout")
                          }
                          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full border border-[#B19EEF]/45 bg-[#B19EEF]/15 px-5 text-sm font-medium text-[#fafafa] transition hover:bg-[#B19EEF]/25"
                        >
                          Daftar Akun Baru
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-xl font-bold">Data Pelanggan</h2>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200">
                          <UserCheck className="h-3.5 w-3.5" />
                          {user.email}
                        </span>
                      </div>

                      <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="name" className="block text-xs font-medium text-white/70 mb-1.5">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={customerData.name}
                        onChange={handleInputChange}
                        required
                        className={inputCls}
                        placeholder="Masukkan nama lengkap"
                      />
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-xs font-medium text-white/70 mb-1.5">
                        Email *
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={customerData.email}
                        onChange={handleInputChange}
                        required
                        className={inputCls}
                        placeholder="email@example.com"
                      />
                    </div>

                    <div>
                      <label htmlFor="phone" className="block text-xs font-medium text-white/70 mb-1.5">
                        Nomor WhatsApp *
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={customerData.phone}
                        onChange={handleInputChange}
                        required
                        className={inputCls}
                        placeholder="08xxxxxxxxxx"
                      />
                    </div>

                    <div>
                      <label htmlFor="address" className="block text-xs font-medium text-white/70 mb-1.5">
                        Alamat Lengkap *
                      </label>
                      <textarea
                        id="address"
                        name="address"
                        value={customerData.address}
                        onChange={handleInputChange}
                        required
                        rows="3"
                        className={inputCls}
                        placeholder="Jalan, Kecamatan, Kabupaten/Kota, Provinsi, Kode Pos"
                      />
                    </div>

                    <div>
                      <label htmlFor="notes" className="block text-xs font-medium text-white/70 mb-1.5">
                        Catatan (Opsional)
                      </label>
                      <textarea
                        id="notes"
                        name="notes"
                        value={customerData.notes}
                        onChange={handleInputChange}
                        rows="2"
                        className={inputCls}
                        placeholder="Catatan tambahan untuk pesanan"
                      />
                    </div>

                    <div className="pt-2">
                      <StarBorder
                        as="button"
                        type="submit"
                        className="w-full"
                        innerClassName="w-full py-3.5 text-sm"
                        color="#ffffff"
                      >
                        Lanjut ke Pembayaran
                      </StarBorder>
                    </div>
                      </form>
                    </>
                  )}
                </div>
              </SpotlightCard>
            )}

            {currentStep === 2 && (
              <SpotlightCard className="p-6 sm:p-7">
                <div className="relative z-10">
                  <h2 className="text-xl font-bold mb-6">Pembayaran QRIS</h2>

                  <div className="text-center mb-6 p-5 rounded-2xl bg-white/[0.03] border border-white/10">
                    <div className="bg-white p-2.5 rounded-2xl inline-block mb-4 shadow-lg">
                      <img
                        src={qrisImg}
                        alt="QRIS Payment"
                        className="w-48 h-48 object-contain rounded-xl"
                      />
                    </div>
                    <p className="text-sm text-white/80 mb-1">
                      Scan QR Code untuk pembayaran via QRIS
                    </p>
                    <p className="text-white/45 text-xs mb-4">
                      Mendukung semua aplikasi mobile banking & e-wallet
                    </p>
                    <div className="text-xl font-extrabold text-[#B19EEF]">
                      Total: {formatPrice(getTotalPrice())}
                    </div>
                  </div>

                  <div className="mb-6">
                    <label
                      htmlFor="payment-proof"
                      className="block text-xs font-medium text-white/75 mb-2"
                    >
                      Upload Bukti Pembayaran (JPG, PNG, WebP, atau PDF maks 5 MB) *
                    </label>
                    <input
                      type="file"
                      id="payment-proof"
                      accept="image/*,application/pdf"
                      onChange={handlePaymentProof}
                      required
                      className="w-full px-3 py-2.5 bg-white/[0.04] border border-white/15 rounded-2xl text-xs text-white file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-white file:text-[#060010] file:font-semibold hover:file:bg-white/90"
                    />
                    {paymentProof && (
                      <p className="text-emerald-400 text-xs mt-2 font-medium">
                        ✓ File terpilih: {paymentProof.name}
                      </p>
                    )}
                  </div>

                  <StarBorder
                    as="button"
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={!paymentProof || isLoading}
                    className={`w-full ${!paymentProof || isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                    innerClassName="w-full py-3.5 text-sm"
                    color="#B19EEF"
                  >
                    {isLoading ? "Memproses..." : "Konfirmasi Pesanan"}
                  </StarBorder>
                </div>
              </SpotlightCard>
            )}
          </div>

          {/* Right Side: Order Summary */}
          <SpotlightCard className="p-6 sm:p-7 h-fit">
            <div className="relative z-10">
              <h2 className="text-xl font-bold mb-6">Ringkasan Pesanan</h2>

              <div className="space-y-4 mb-6">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 py-3.5 border-b border-white/10"
                  >
                    <img
                      src={item.img || "/placeholder-book.jpg"}
                      alt={item.title}
                      className="w-14 h-20 object-cover rounded-xl border border-white/10 mx-auto sm:mx-0 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        <h3 className="font-semibold text-sm text-white">
                          {item.title}
                        </h3>
                        {item.promoBadge && (
                          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                            {item.promoBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/50 mb-2 text-center sm:text-left">
                        {item.author && `oleh ${item.author}`}
                      </p>
                      {(() => {
                        const bonusInfo = bonusSummary.byItemId[item.id];
                        if (!bonusInfo || bonusInfo.status === "none") return null;
                        if (bonusInfo.granted > 0) {
                          return (
                            <p className="mb-2 text-center text-[11px] font-medium text-emerald-300 sm:text-left">
                              +{bonusInfo.granted} sesi gratis otomatis ditambahkan ke kuota booking
                            </p>
                          );
                        }
                        if (bonusInfo.status === "already_purchased") {
                          return (
                            <p className="mb-2 text-center text-[11px] text-white/45 sm:text-left">
                              Bonus pembeli pertama sudah pernah digunakan di akun ini
                            </p>
                          );
                        }
                        if (bonusInfo.status === "login_required") {
                          return (
                            <p className="mb-2 text-center text-[11px] text-amber-200/80 sm:text-left">
                              Masuk akun untuk cek kelayakan +{item.bonusSessions} sesi gratis pembeli pertama
                            </p>
                          );
                        }
                        return null;
                      })()}

                      <div className="flex items-center justify-center sm:justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                            className="w-7 h-7 bg-white/[0.07] hover:bg-white/[0.15] border border-white/10 text-white rounded-full flex items-center justify-center transition"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="text-sm font-semibold w-6 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                            className="w-7 h-7 bg-white/[0.07] hover:bg-white/[0.15] border border-white/10 text-white rounded-full flex items-center justify-center transition"
                          >
                            <Plus size={13} />
                          </button>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="w-7 h-7 bg-white/[0.04] hover:bg-red-500/20 text-white/50 hover:text-red-400 rounded-full flex items-center justify-center transition ml-1"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        <div className="text-right">
                          {item.originalPrice &&
                            item.originalPrice > item.price && (
                              <p className="text-[11px] text-white/40 line-through tabular-nums">
                                {formatPrice(item.originalPrice * item.quantity)}
                              </p>
                            )}
                          <p className="text-sm font-bold text-[#B19EEF] tabular-nums">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 text-sm">
                <div className="flex justify-between text-white/60">
                  <span>Subtotal</span>
                  <span className="text-white font-medium">
                    {formatPrice(getTotalPrice())}
                  </span>
                </div>
                {(() => {
                  const totalSavings = items.reduce((sum, item) => {
                    if (item.originalPrice && item.originalPrice > item.price) {
                      return sum + (item.originalPrice - item.price) * item.quantity;
                    }
                    return sum;
                  }, 0);
                  return totalSavings > 0 ? (
                    <div className="flex justify-between text-emerald-300">
                      <span>Hemat Promo</span>
                      <span className="font-medium tabular-nums">
                        -{formatPrice(totalSavings)}
                      </span>
                    </div>
                  ) : null;
                })()}
                {bonusSummary.totalBonusSessions > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Bonus Pertemuan</span>
                    <span className="font-medium tabular-nums">
                      +{bonusSummary.totalBonusSessions} Sesi Gratis
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-white/60">
                  <span>Ongkir</span>
                  <span className="text-white font-medium">Gratis</span>
                </div>
                <div className="flex justify-between items-center text-lg font-extrabold text-white border-t border-white/10 pt-3 mt-2">
                  <span>Total</span>
                  <span className="text-[#B19EEF]">{formatPrice(getTotalPrice())}</span>
                </div>
              </div>

              {currentStep === 2 && (
                <div className="mt-6 border-t border-white/10 pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white/45 mb-2.5">
                    Data Pelanggan
                  </h3>
                  <div className="text-xs space-y-1.5 text-white/70">
                    <p>
                      <strong className="text-white">Nama:</strong> {customerData.name}
                    </p>
                    <p>
                      <strong className="text-white">Email:</strong> {customerData.email}
                    </p>
                    <p>
                      <strong className="text-white">HP:</strong> {customerData.phone}
                    </p>
                    <p>
                      <strong className="text-white">Alamat:</strong> {customerData.address}
                    </p>
                    {customerData.notes && (
                      <p>
                        <strong className="text-white">Catatan:</strong> {customerData.notes}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Checkout;
