import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../utils/supabase";

const RATING_LABELS = {
  1: "Kurang",
  2: "Cukup",
  3: "Bagus",
  4: "Sangat Bagus",
  5: "Luar Biasa",
};

const EXT_MAP = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ReviewModal = ({
  open,
  onClose,
  target,
  defaultName = "",
  defaultRatingLabel = "",
  onSaved,
}) => {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerRatingLabel, setReviewerRatingLabel] = useState("");
  const [comment, setComment] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !target) return;
    const existing = target.existingReview;
    setRating(existing?.rating || 5);
    setHoverRating(0);
    setReviewerName(existing?.reviewer_name || defaultName || "");
    setReviewerRatingLabel(
      existing?.reviewer_rating_label ?? defaultRatingLabel ?? "",
    );
    setComment(existing?.comment || "");
    setImageUrl(existing?.image_url || "");
    setUploadingImg(false);
    setError("");
  }, [open, target, defaultName, defaultRatingLabel]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleUploadImage = async (file) => {
    if (!file || !target?.order_item_id) return;
    const ext = EXT_MAP[file.type];
    if (!ext) {
      setError("Format foto harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }
    if (!user?.id) {
      setError("Sesi login tidak ditemukan. Silakan masuk ulang.");
      return;
    }

    setUploadingImg(true);
    setError("");
    const path = `${user.id}/${target.order_item_id}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("review-images")
      .upload(path, file, {
        contentType: file.type,
        cacheControl: "31536000",
      });
    if (upErr) {
      setUploadingImg(false);
      setError("Gagal mengunggah foto: " + upErr.message);
      return;
    }
    const { data } = supabase.storage.from("review-images").getPublicUrl(path);
    setImageUrl(data.publicUrl);
    setUploadingImg(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!target?.order_item_id || uploadingImg) return;
    const trimmedComment = comment.trim();
    if (trimmedComment.length < 5) {
      setError("Tulis testimoni minimal 5 karakter ya.");
      return;
    }
    setSaving(true);
    setError("");

    const { data, error: rpcError } = await supabase.rpc("save_product_review", {
      p_order_item_id: Number(target.order_item_id),
      p_rating: Number(rating),
      p_comment: trimmedComment,
      p_reviewer_name: reviewerName.trim(),
      p_reviewer_rating_label: reviewerRatingLabel.trim(),
      p_image_url: imageUrl.trim() || null,
    });

    setSaving(false);
    if (rpcError) {
      setError(rpcError.message || "Gagal menyimpan testimoni.");
      return;
    }
    onSaved?.(data);
    onClose?.();
  };

  const activeStar = hoverRating || rating;

  return (
    <AnimatePresence>
      {open && target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111116] text-[#fafafa] shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, #B19EEF 50%, transparent 100%)",
              }}
            />

            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Pembeli Terverifikasi</span>
                </div>
                <h3 className="mt-2 truncate font-instrument-serif text-2xl capitalize text-[#fafafa]">
                  {target.existingReview ? "Edit Testimoni" : "Beri Testimoni"}
                </h3>
                <p className="mt-0.5 truncate text-xs text-neutral-400">
                  {target.item_type === "course" ? "Kelas" : "E-Book"}:{" "}
                  <strong className="font-medium text-neutral-200">
                    {target.title}
                  </strong>
                  {target.order_code ? ` · ${target.order_code}` : ""}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal testimoni"
                onClick={onClose}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] bg-[#16161d] text-neutral-400 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {/* Star Rating Picker */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium text-neutral-300">
                    Penilaian Kamu
                  </label>
                  <span className="font-mono text-xs text-amber-300">
                    {activeStar}/5 · {RATING_LABELS[activeStar]}
                  </span>
                </div>
                <div
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0a0a0e] p-2"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= activeStar;
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverRating(star)}
                        onClick={() => setRating(star)}
                        aria-label={`Beri ${star} bintang`}
                        className="cursor-pointer rounded-lg p-1.5 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#B19EEF]"
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            filled
                              ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.35)]"
                              : "text-neutral-600"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                    Nama Tampil *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Nama kamu"
                    className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-3 text-sm text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                    Rating Catur / Status (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={reviewerRatingLabel}
                    onChange={(e) => setReviewerRatingLabel(e.target.value)}
                    placeholder="mis. Chess.com 1450 / Siswa"
                    className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#0a0a0e] px-3 text-sm text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-neutral-300">
                    Testimoni *
                  </label>
                  <span className="font-mono text-[11px] text-neutral-500">
                    {comment.trim().length}/1000
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    target.item_type === "course"
                      ? "Ceritakan pengalaman belajar, penjelasan coach, atau perkembangan permainanmu..."
                      : "Ceritakan isi buku, penyajian materi, atau manfaat yang kamu rasakan..."
                  }
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0a0a0e] p-3 text-sm leading-relaxed text-[#fafafa] placeholder:text-neutral-500 focus:border-[#B19EEF] focus:outline-none"
                />
              </div>

              {/* Optional Photo Upload */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-300">
                  <ImagePlus className="h-3.5 w-3.5 text-[#B19EEF]" />
                  <span>Foto Testimoni (Opsional)</span>
                </label>

                {imageUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#0a0a0e]">
                    <img
                      src={imageUrl}
                      alt="Pratinjau foto testimoni"
                      className="h-36 w-full object-cover"
                    />
                    <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] bg-[#111116]/90 px-3 py-2">
                      <label
                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#16161d] px-2.5 text-[11px] font-medium text-neutral-200 hover:bg-[#1e1e28] ${
                          uploadingImg ? "pointer-events-none opacity-50" : ""
                        }`}
                      >
                        {uploadingImg ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                        <span>{uploadingImg ? "Mengunggah..." : "Ganti Foto"}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingImg}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (f) handleUploadImage(f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={uploadingImg}
                        onClick={() => setImageUrl("")}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-red-400/25 bg-red-500/10 px-2.5 text-[11px] font-medium text-red-200 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/[0.16] bg-[#0a0a0e] px-4 py-4 text-center transition hover:border-[#B19EEF]/50 hover:bg-white/[0.02] ${
                      uploadingImg ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    {uploadingImg ? (
                      <Loader2 className="h-5 w-5 animate-spin text-[#B19EEF]" />
                    ) : (
                      <Upload className="h-5 w-5 text-neutral-400" />
                    )}
                    <span className="text-xs font-medium text-neutral-200">
                      {uploadingImg
                        ? "Mengunggah foto..."
                        : target.item_type === "course"
                          ? "Upload foto sesi latihan / tangkapan layar (opsional)"
                          : "Upload foto e-book / catatan belajar (opsional)"}
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      JPG, PNG, atau WebP · maks 5 MB
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImg}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) handleUploadImage(f);
                      }}
                    />
                  </label>
                )}
              </div>

              {error && (
                <div className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-white/[0.12] bg-[#16161d] px-4 text-xs font-medium text-neutral-200 transition hover:bg-[#1e1e28]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImg}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#fafafa] to-[#e4e4e7] px-4 text-xs font-semibold text-[#0a0a0a] shadow-sm transition hover:brightness-105 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {target.existingReview ? "Simpan Perubahan" : "Kirim Testimoni"}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ReviewModal;
