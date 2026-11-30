// Parsing & sanitasi konten rich-text blog (H1/H2/H3, Bold/Italic/Underline, Gambar, Video YouTube & TikTok)

const HTML_TAG_RE = /<\/?(p|h1|h2|h3|h4|div|ul|ol|li|blockquote|img|iframe|figure|strong|b|em|i|u|br)\b/i;

export const parseVideoEmbed = (rawUrl = "") => {
  const url = rawUrl.trim();
  if (!url) return null;

  // YouTube Shorts (vertikal 9:16)
  const ytShorts = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
  if (ytShorts) {
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube.com/embed/${ytShorts[1]}`,
      isVertical: true,
    };
  }

  // YouTube biasa (watch?v=, youtu.be/, embed/)
  const yt =
    url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) ||
    url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/) ||
    url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
  if (yt) {
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube.com/embed/${yt[1]}`,
      isVertical: false,
    };
  }

  // TikTok (tiktok.com/@user/video/1234567890 atau tiktok.com/embed/v2/1234567890)
  const tt =
    url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/) ||
    url.match(/tiktok\.com\/embed\/v2\/(\d+)/) ||
    url.match(/tiktok\.com\/.*\/video\/(\d+)/);
  if (tt) {
    return {
      provider: "tiktok",
      embedUrl: `https://www.tiktok.com/embed/v2/${tt[1]}`,
      isVertical: true,
    };
  }

  return null;
};

export const escapeHtml = (str = "") =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Konversi artikel plain-text lama ke HTML paragraf agar kompatibel dengan editor baru
export const normalizeBlogHtml = (content = "") => {
  const trimmed = (content || "").trim();
  if (!trimmed) return "";
  if (HTML_TAG_RE.test(trimmed)) return trimmed;
  return trimmed
    .split(/\n\s*\n/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, "<br/>")}</p>`)
    .join("");
};

export const stripHtml = (html = "") => {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const ALLOWED_IFRAME_PREFIXES = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://www.tiktok.com/embed/",
];

// Sanitasi HTML di browser sebelum dirender ke halaman publik
export const sanitizeBlogHtml = (rawContent = "") => {
  const html = normalizeBlogHtml(rawContent);
  if (typeof window === "undefined" || !html) return html;

  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style, object, embed, form, input, button").forEach((el) =>
    el.remove(),
  );

  doc.querySelectorAll("*").forEach((el) => {
    // Hapus semua event handler inline (onclick, onerror, dll) & javascript: URL
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = (attr.value || "").trim().toLowerCase();
      if (name.startsWith("on") || val.startsWith("javascript:")) {
        el.removeAttribute(attr.name);
      }
    }

    if (el.tagName === "IFRAME") {
      const src = el.getAttribute("src") || "";
      const allowed = ALLOWED_IFRAME_PREFIXES.some((p) => src.startsWith(p));
      if (!allowed) {
        el.remove();
        return;
      }
      el.setAttribute("allowfullscreen", "true");
      el.setAttribute("loading", "lazy");
    }

    if (el.tagName === "A") {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  });

  return doc.body.innerHTML;
};
