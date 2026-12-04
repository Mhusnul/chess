import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import useCartStore from "../../store/cartStore";

const EASE = [0.22, 1, 0.36, 1];

const Cart = () => {
  const reduce = useReducedMotion();
  const {
    items,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    getTotalItems,
    getTotalPrice,
  } = useCartStore();

  const formatPrice = (price) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(price);

  const goCheckout = () => {
    closeCart();
    if (window.location.pathname !== "/checkout") {
      window.history.pushState({}, "", "/checkout");
      window.dispatchEvent(new PopStateEvent("popstate"));
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.22 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
            onClick={closeCart}
          />

          <motion.aside
            aria-label="Keranjang Belanja"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: reduce ? 0.1 : 0.32, ease: EASE }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0e0e13] font-jakarta text-[#fafafa] shadow-2xl"
          >
            {/* Top accent line */}
            <div
              aria-hidden="true"
              className="pointer-events-none h-[1.5px] w-full shrink-0"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, #B19EEF 50%, transparent 100%)",
              }}
            />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#B19EEF]/30 bg-[#B19EEF]/10 text-[#B19EEF]">
                  <ShoppingBag size={18} />
                </div>
                <div>
                  <h2 className="font-instrument-serif text-2xl leading-none text-[#fafafa]">
                    Keranjang Belanja
                  </h2>
                  <p className="mt-1 text-xs text-[#a3a3a3]">
                    {items.length > 0
                      ? `${getTotalItems()} item dalam keranjang`
                      : "Belum ada item terpilih"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Tutup keranjang"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-neutral-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            {/* Cart Content */}
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-white/10 bg-[#15151b]">
                  <ShoppingBag size={28} className="text-neutral-500" />
                </div>
                <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                  Keranjang Kosong
                </h3>
                <p className="mt-2 mb-6 max-w-xs text-sm leading-relaxed text-[#a3a3a3]">
                  Belum ada buku atau kelas yang ditambahkan. Jelajahi katalog
                  kami untuk mulai belajar catur.
                </p>
                <button
                  type="button"
                  onClick={closeCart}
                  className="cursor-pointer rounded-full bg-[#fafafa] px-6 py-2.5 text-sm font-semibold text-[#0a0a0a] transition hover:bg-neutral-200"
                >
                  Mulai Belanja
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {items.map((item) => {
                    const isCourse =
                      item.type === "course" ||
                      String(item.id).startsWith("course-");
                    const unitLabel = isCourse ? "pertemuan" : "buku";

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/[0.08] bg-[#15151b] p-4"
                      >
                        <div className="flex gap-3.5">
                          <img
                            src={item.img}
                            alt={item.title}
                            className="h-20 w-14 shrink-0 rounded-xl border border-white/10 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-block rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                                {isCourse ? "Kelas" : "E-Book"}
                              </span>
                              {item.promoBadge && (
                                <span className="inline-block rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                                  {item.promoBadge}
                                </span>
                              )}
                            </div>
                            <h4 className="mt-1 line-clamp-2 text-sm font-semibold text-[#fafafa]">
                              {item.title}
                            </h4>
                            <p className="mt-0.5 text-xs text-neutral-400">
                              {item.author}
                            </p>
                            {isCourse && Number(item.bonusSessions) > 0 && (
                              <p className="mt-1 text-[11px] font-medium text-emerald-300">
                                +{item.bonusSessions} sesi bonus gratis
                                {item.promoFirstTimeOnly
                                  ? " (pembeli pertama)"
                                  : ""}
                              </p>
                            )}
                            <div className="mt-2 flex items-center justify-between">
                              <div className="flex flex-wrap items-baseline gap-1.5">
                                {item.originalPrice &&
                                  item.originalPrice > item.price && (
                                    <span className="text-[11px] text-neutral-500 line-through tabular-nums">
                                      {formatPrice(item.originalPrice)}
                                    </span>
                                  )}
                                <span className="text-sm font-semibold text-white tabular-nums">
                                  {formatPrice(item.price)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.id)}
                                aria-label="Hapus item"
                                className="cursor-pointer text-neutral-500 transition hover:text-red-400"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Kurangi jumlah"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/40 text-white transition hover:border-white/25 hover:bg-white/10"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="min-w-[82px] text-center text-xs font-medium text-neutral-300 tabular-nums">
                              {item.quantity} {unitLabel}
                            </span>
                            <button
                              type="button"
                              aria-label="Tambah jumlah"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/40 text-white transition hover:border-white/25 hover:bg-white/10"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <div className="text-sm font-bold text-[#B19EEF] tabular-nums">
                            {formatPrice(item.price * item.quantity)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-4 border-t border-white/[0.08] bg-[#0a0a0e] p-5">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-neutral-400">
                      <span>Total Item</span>
                      <span>{getTotalItems()} item</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-medium text-neutral-300">
                        Total Harga
                      </span>
                      <span className="font-instrument-serif text-2xl text-[#fafafa] tabular-nums">
                        {formatPrice(getTotalPrice())}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={goCheckout}
                      className="group/btn inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-5 text-sm font-semibold text-[#0a0a0a] shadow-[0_0_24px_rgba(177,158,239,0.22)] transition-all hover:bg-neutral-200 hover:shadow-[0_0_30px_rgba(177,158,239,0.35)] active:scale-[0.98]"
                    >
                      <span>Checkout Sekarang</span>
                      <ArrowRight
                        size={15}
                        className="transition-transform group-hover/btn:translate-x-0.5"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={clearCart}
                      className="w-full cursor-pointer rounded-full border border-white/10 bg-transparent py-2.5 text-xs font-medium text-neutral-400 transition hover:bg-white/[0.05] hover:text-white"
                    >
                      Kosongkan Keranjang
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default Cart;
