import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Image as ImageIcon,
  Video,
  Upload,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { supabase } from "../../utils/supabase";
import {
  normalizeBlogHtml,
  parseVideoEmbed,
  escapeHtml,
} from "../../utils/blogContent";

const BLOCK_OPTIONS = [
  { value: "P", label: "Normal" },
  { value: "H1", label: "Heading 1 (H1)" },
  { value: "H2", label: "Heading 2 (H2)" },
  { value: "H3", label: "Heading 3 (H3)" },
];

const RichTextEditor = ({ value, onChange, onUploadStateChange }) => {
  const editorRef = useRef(null);
  const fileRef = useRef(null);
  const savedRangeRef = useRef(null);

  const [blockType, setBlockType] = useState("P");
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
  });

  // Panel sisip media ('image' | 'video' | null)
  const [panel, setPanel] = useState(null);
  const [imgUrl, setImgUrl] = useState("");
  const [imgCaption, setImgCaption] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);

  const [videoUrl, setVideoUrl] = useState("");
  const [panelError, setPanelError] = useState("");

  // Sinkronisasi nilai awal ke editor saat membuka artikel berbeda
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = normalizeBlogHtml(value || "");
    if (el.innerHTML !== normalized) {
      el.innerHTML = normalized;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncValue = () => {
    if (!editorRef.current) return;
    onChange(editorRef.current.innerHTML);
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const updateToolbarState = () => {
    saveSelection();
    try {
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
      });
      const rawBlock = (document.queryCommandValue("formatBlock") || "p")
        .replace(/[<>]/g, "")
        .toUpperCase();
      setBlockType(["H1", "H2", "H3"].includes(rawBlock) ? rawBlock : "P");
    } catch {
      // Abaikan jika browser tidak mendukung queryCommandState
    }
  };

  const exec = (cmd, arg = null) => {
    restoreSelection();
    document.execCommand(cmd, false, arg);
    syncValue();
    updateToolbarState();
  };

  const applyBlock = (tag) => {
    restoreSelection();
    document.execCommand("formatBlock", false, `<${tag}>`);
    setBlockType(tag);
    syncValue();
  };

  const insertHtmlAtCursor = (html) => {
    restoreSelection();
    const el = editorRef.current;
    if (!el) return;

    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !el.contains(sel.anchorNode)) {
      // Jika kursor tidak di dalam editor, tambahkan di akhir
      el.insertAdjacentHTML("beforeend", html);
    } else {
      document.execCommand("insertHTML", false, html);
    }
    syncValue();
  };

  const handleUploadInlineImage = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return setPanelError("Ukuran gambar maksimal 5 MB.");
    }
    setPanelError("");
    setUploadingImg(true);
    onUploadStateChange?.(true);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `inline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error: err } = await supabase.storage
      .from("blog-covers")
      .upload(path, file, { contentType: file.type, cacheControl: "31536000" });

    setUploadingImg(false);
    onUploadStateChange?.(false);

    if (err) return setPanelError("Upload gagal: " + err.message);
    const { data } = supabase.storage.from("blog-covers").getPublicUrl(path);
    setImgUrl(data.publicUrl);
  };

  const confirmInsertImage = () => {
    const src = imgUrl.trim();
    if (!src) return setPanelError("Masukkan URL gambar atau upload file dulu.");
    const cap = imgCaption.trim();
    const figHtml =
      `<figure class="blog-figure">` +
      `<img src="${escapeHtml(src)}" alt="${escapeHtml(cap || "Gambar artikel")}" />` +
      (cap ? `<figcaption>${escapeHtml(cap)}</figcaption>` : "") +
      `</figure><p><br/></p>`;
    insertHtmlAtCursor(figHtml);
    setImgUrl("");
    setImgCaption("");
    setPanelError("");
    setPanel(null);
  };

  const confirmInsertVideo = () => {
    const parsed = parseVideoEmbed(videoUrl);
    if (!parsed) {
      return setPanelError(
        "Link tidak dikenali. Gunakan link YouTube (watch / youtu.be / shorts) atau TikTok (tiktok.com/@user/video/ID).",
      );
    }
    const cls = parsed.isVertical
      ? "blog-embed blog-embed-vertical"
      : "blog-embed blog-embed-video";
    const embedHtml =
      `<div class="${cls}" contenteditable="false">` +
      `<iframe src="${escapeHtml(parsed.embedUrl)}" title="Video ${parsed.provider}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>` +
      `</div><p><br/></p>`;
    insertHtmlAtCursor(embedHtml);
    setVideoUrl("");
    setPanelError("");
    setPanel(null);
  };

  const openPanel = (name) => {
    saveSelection();
    setPanelError("");
    setPanel((cur) => (cur === name ? null : name));
  };

  const btnCls = (active) =>
    `cursor-pointer rounded-lg p-2 text-sm transition ${
      active
        ? "bg-[#B19EEF] text-[#09090d]"
        : "text-neutral-300 hover:bg-white/[0.08] hover:text-white"
    }`;

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.12] bg-[#0a0a0e] transition focus-within:border-[#B19EEF] focus-within:ring-2 focus-within:ring-[#B19EEF]/20">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-white/[0.08] bg-[#16161e] px-3 py-2">
        {/* Pilihan Ukuran / Heading */}
        <select
          aria-label="Ukuran Teks"
          value={blockType}
          onChange={(e) => applyBlock(e.target.value)}
          className="mr-1 rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-2.5 py-1.5 text-xs font-medium text-[#fafafa] [color-scheme:dark] focus:border-[#B19EEF] focus:outline-none"
        >
          {BLOCK_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <span className="mx-1 h-5 w-px bg-white/[0.1]" />

        {/* Bold, Italic, Underline */}
        <button
          type="button"
          title="Bold (Ctrl+B)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("bold")}
          className={btnCls(activeFormats.bold)}
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Italic (Ctrl+I)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("italic")}
          className={btnCls(activeFormats.italic)}
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Underline (Ctrl+U)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("underline")}
          className={btnCls(activeFormats.underline)}
        >
          <Underline className="w-4 h-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-white/[0.1]" />

        {/* List & Quote */}
        <button
          type="button"
          title="Bullet List"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("insertUnorderedList")}
          className={btnCls(false)}
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Numbered List"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("insertOrderedList")}
          className={btnCls(false)}
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Kutipan (Quote)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyBlock("BLOCKQUOTE")}
          className={btnCls(false)}
        >
          <Quote className="w-4 h-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-white/[0.1]" />

        {/* Sisipkan Gambar & Video */}
        <button
          type="button"
          onClick={() => openPanel("image")}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            panel === "image"
              ? "bg-[#B19EEF] font-semibold text-[#09090d]"
              : "border border-white/[0.12] bg-[#0a0a0e] text-neutral-200 hover:border-white/25 hover:bg-white/[0.06]"
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" /> Gambar
        </button>
        <button
          type="button"
          onClick={() => openPanel("video")}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            panel === "video"
              ? "bg-[#B19EEF] font-semibold text-[#09090d]"
              : "border border-white/[0.12] bg-[#0a0a0e] text-neutral-200 hover:border-white/25 hover:bg-white/[0.06]"
          }`}
        >
          <Video className="w-3.5 h-3.5" /> Video YT / TikTok
        </button>
      </div>

      {/* Panel Sisip Gambar */}
      {panel === "image" && (
        <div className="space-y-2.5 border-b border-[#B19EEF]/25 bg-[#161522] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#fafafa]">
              Sisipkan Gambar ke Artikel
            </span>
            <button
              type="button"
              onClick={() => setPanel(null)}
              className="cursor-pointer rounded p-1 text-neutral-400 transition hover:bg-white/[0.08] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleUploadInlineImage(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={uploadingImg}
                onClick={() => fileRef.current?.click()}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/[0.18] bg-[#0a0a0e] px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-[#B19EEF]/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploadingImg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B19EEF]" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploadingImg ? "Mengunggah..." : "Upload Gambar (maks 5 MB)"}
              </button>
            </div>
            <input
              value={imgUrl}
              onChange={(e) => setImgUrl(e.target.value)}
              placeholder="Atau tempel URL gambar..."
              className="w-full rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-3 py-2 text-xs text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <input
              value={imgCaption}
              onChange={(e) => setImgCaption(e.target.value)}
              placeholder="Keterangan gambar / caption (opsional)"
              className="flex-1 rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-3 py-2 text-xs text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none"
            />
            <button
              type="button"
              disabled={uploadingImg}
              onClick={confirmInsertImage}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-4 py-2 text-xs font-semibold text-[#0a0a0a] shadow-sm transition hover:brightness-105 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" /> Sisipkan
            </button>
          </div>

          {panelError && <p className="text-xs text-red-300">{panelError}</p>}
        </div>
      )}

      {/* Panel Sisip Video YouTube / TikTok */}
      {panel === "video" && (
        <div className="space-y-2.5 border-b border-[#B19EEF]/25 bg-[#161522] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#fafafa]">
              Sisipkan Video YouTube atau TikTok
            </span>
            <button
              type="button"
              onClick={() => setPanel(null)}
              className="cursor-pointer rounded p-1 text-neutral-400 transition hover:bg-white/[0.08] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-2">
            <input
              value={videoUrl}
              onChange={(e) => {
                setVideoUrl(e.target.value);
                setPanelError("");
              }}
              placeholder="Tempel link YouTube / Shorts / TikTok (contoh: https://www.tiktok.com/@user/video/123...)"
              className="flex-1 rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-3 py-2 text-xs text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none"
            />
            <button
              type="button"
              onClick={confirmInsertVideo}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-4 py-2 text-xs font-semibold text-[#0a0a0a] shadow-sm transition hover:brightness-105"
            >
              <Check className="w-3.5 h-3.5" /> Sisipkan
            </button>
          </div>

          {panelError && <p className="text-xs text-red-300">{panelError}</p>}
        </div>
      )}

      {/* Area Menulis WYSIWYG */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={syncValue}
        onKeyUp={updateToolbarState}
        onMouseUp={updateToolbarState}
        onBlur={saveSelection}
        data-placeholder="Tulis isi artikel di sini... Gunakan toolbar di atas untuk Heading (H1/H2/H3), Bold, Italic, Underline, Gambar, atau Video YouTube/TikTok."
        className="blog-editor-prose min-h-[320px] max-h-[540px] overflow-y-auto px-4 py-3.5 text-sm text-[#e4e4e7] focus:outline-none"
      />
    </div>
  );
};

export default RichTextEditor;
