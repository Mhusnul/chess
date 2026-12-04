import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const DEFAULT_SETTINGS = {
  whatsapp_number: "6282340875540",
  contact_email: "dzithschess@gmail.com",
  location: "Jakarta",
  business_hours_weekday: "Senin - Jumat: 09:00 - 18:00",
  business_hours_weekend: "Sabtu - Minggu: Tutup",
  youtube_embed_url: "https://www.youtube.com/embed/GqHo3jUQ1Eo?si=RVTLsYZEwgJEKjZK",
  saweria_url: "https://saweria.co/dzithschess",
  sociabuzz_url: "https://sociabuzz.com/dziths",
  youtube_url: "https://www.youtube.com/@dzithschess",
  instagram_url: "https://www.instagram.com/dzithschess",
  twitch_url: "https://www.twitch.tv/cmdziths",
  tiktok_url: "https://www.tiktok.com/@dziths",
  registration_open: true,
  registration_label: "Pendaftaran Kelas Dibuka",
  youtube_handle: "@dzithschess",
  instagram_handle: "@dzithschess",
  twitch_handle: "cmdziths",
  tiktok_handle: "@dziths",
};

// Ubah link YouTube biasa (watch?v=... atau youtu.be/...) menjadi format /embed/ otomatis
export const toYoutubeEmbed = (url = "") => {
  const s = url.trim();
  if (!s) return DEFAULT_SETTINGS.youtube_embed_url;
  if (s.includes("/embed/")) return s;
  const m =
    s.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) ||
    s.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : s;
};

let cachedSettings = null;
let inflight = null;

export const refreshSiteSettingsCache = (next) => {
  cachedSettings = { ...DEFAULT_SETTINGS, ...next };
};

export const useSiteSettings = () => {
  const [settings, setSettings] = useState(cachedSettings || DEFAULT_SETTINGS);

  useEffect(() => {
    if (cachedSettings) return;
    if (!inflight) {
      inflight = supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle()
        .then(({ data }) => {
          if (data) cachedSettings = { ...DEFAULT_SETTINGS, ...data };
          return cachedSettings || DEFAULT_SETTINGS;
        })
        .finally(() => {
          inflight = null;
        });
    }
    inflight.then((res) => setSettings(res));
  }, []);

  return settings;
};
