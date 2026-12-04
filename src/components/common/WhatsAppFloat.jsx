import React from "react";
import { MessageCircle } from "lucide-react";
import { useSiteSettings } from "../../hooks/useSiteSettings";

const WhatsAppFloat = () => {
  const { whatsapp_number: whatsappNumber } = useSiteSettings();

  const handleWhatsAppClick = () => {
    const message = encodeURIComponent(
      `Message Dziths Chess on WhatsApp. https://wa.me/${whatsappNumber}`,
    );

    const isMobile =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent,
      );

    if (isMobile) {
      const mobileUrl = `whatsapp://send?phone=${whatsappNumber}&text=${message}`;
      const webUrl = `https://wa.me/${whatsappNumber}?text=${message}`;

      window.location.href = mobileUrl;

      setTimeout(() => {
        window.open(webUrl, "_blank");
      }, 1000);
    } else {
      window.open(`https://wa.me/${whatsappNumber}?text=${message}`, "_blank");
    }
  };

  return (
    <button
      onClick={handleWhatsAppClick}
      className="fixed bottom-6 right-6 z-40 group flex items-center gap-2.5 bg-[#0b0716]/90 hover:bg-[#130d24] backdrop-blur-xl border border-white/15 hover:border-white/35 text-white px-4 py-3 rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.65)] transition-all duration-300 hover:scale-105 font-jakarta"
      title="Chat WhatsApp Admin"
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
      </span>
      <MessageCircle size={18} className="text-white" />
      <span className="hidden sm:inline text-xs font-semibold">Chat Admin</span>
    </button>
  );
};

export default WhatsAppFloat;
